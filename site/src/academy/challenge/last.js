// These two incident reports predate the checkout used in the guided course.
// Keep the evidence pinned to the revision discussed in each report.
const upstream='https://github.com/verl-project/verl';
const streamUrl=upstream+'/issues/7990';
const restoreUrl=upstream+'/issues/7952';
const streamCode=upstream+'/blob/10db40d0da4d59150bb389960b77585f81a89b8d/verl/';
const restoreCode=upstream+'/blob/23a341e361e18063b4ec53e1f7cc4eae68f102cf/verl/';

const admission=[
  ['gate','一个副本最多让几个生成请求进门',[['all','8 个'],['thin','4 个'],['leave','7 个']]],
  ['engine','引擎每拍能完成的份数',[['seven','7 份'],['four','4 份']]],
  ['timeout','监控程序最多等多久',[['six','6 拍'],['twelve','12 拍']]],
];
const saving=[
  ['mode','请求异步保存',[['async','开启'],['sync','关闭']]],
  ['every','每隔几步保存一次',[['three','3 步'],['one','1 步'],['two','2 步']]],
  ['resume','重启时的读档方式',[['auto','自动查找'],['disable','禁用读档']]],
];

function valid(controls,values){
  return controls.every(([id,,choices])=>choices.some(([v])=>v===values?.[id]));
}
function oneChange(controls,values){
  return valid(controls,values)&&controls.filter(([id,,choices])=>choices[0][0]!==values[id]).length===1;
}

// The waiting room and the engine are deliberately distinct. While paused,
// an admitted request still holds its slot. Assume no other control traffic.
function simulateCalls(config){
  if(!valid(admission,config))throw new RangeError('请检查入口、引擎和等待时间。');
  const slots=8,total=14;
  const limit={all:8,thin:4,leave:7}[config.gate];
  const rate=config.engine==='seven'?7:4;
  const timeout=config.timeout==='six'?6:12;
  const free=slots-limit;
  // A no-pause reference helps distinguish a lower service rate from a stall.
  const normal=Math.ceil(total/Math.min(limit,rate));
  let completed=0,tick=0,paused=true;
  const log=['开始　已进门 '+limit+'，门外 '+(total-limit)+'，空位 '+free+'。'];
  while(tick<timeout&&completed<total){
    tick++;
    if(paused){
      if(free>0){
        paused=false;
        log.push('第 1 拍　唤醒成功，拍末释放控制名额。');
      }else if(tick===1||tick===timeout){
        log.push('第 '+tick+' 拍　唤醒仍在排队，完成 0 份。');
      }
    }else{
      const batch=Math.min(limit,rate,total-completed);
      completed+=batch;
      log.push('第 '+tick+' 拍　完成 '+batch+' 份，累计 '+completed+' 份。');
    }
  }
  if(completed<total)log.push('到达等待上限，监控程序终止本轮。');
  return {completed,tick,normal,free,trace:log.join('\n')};
}

const stream={
  id:'stream',
  title:'采样还在排队，训练却停住了',
  brief:'训练和作答共用显卡。每步训练结束，系统要更新模型，再唤醒作答服务。值班时发现更新一直没结束。请找出能说明哪条调用在等的现场记录，以及决定调用入口总容量的源码，再让小实验中的所有请求按时完成。',
  source:'verl #7990 · 训练超时报告',
  url:streamUrl,
  scope:'报告来自一台配有 8 张 B300 的机器。现场数据按原帖摘记，源码对应复测前的 10db40d。Ray 管理服务调用，vLLM 负责生成答案。下方 8 个名额是教学缩放，与显卡数量无关。',
  evidence:[
    {id:'batch',kind:'日志',label:'本轮任务量',url:streamUrl,
      body:'上游启动配置\n题目 256 道，每题生成 8 份\n生成服务有 2 个副本\n合计 2,048 份。未记录各副本同时在执行多少份。'},
    {id:'code',kind:'源码',label:'服务入口的并发预算',url:streamCode+'workers/rollout/replica.py#L256-L260',
      body:'replica.py · 36、257–260 行摘录\nCONTROL_METHOD_CONCURRENCY = 16\ndef max_concurrency(self) -> int:\n    return max(1000, self.config.max_num_seqs + CONTROL_METHOD_CONCURRENCY)\n\n原帖中的 max_num_seqs 为 256。它限制引擎调度的序列数。这个函数则返回 Ray 服务入口接受的并发调用总数。'},
    {id:'env',kind:'配置',label:'训练机软件版本',url:streamUrl,
      body:'原帖环境\nRay 2.57.0\nvLLM 0.24.0\n精度 BF16\n每个作答副本用 4 张卡，每次更新后需要同步模型。'},
    {id:'log',kind:'日志',label:'停滞时的任务快照',url:streamUrl,
      body:'上游训练现场摘要\nwake_up　PENDING_ACTOR_TASK_ORDERING_OR_CONCURRENCY\ngenerate　仍有未结束和待准入的调用\n训练端　卡在 ray.get\n\n唤醒调用仍在等调度顺序或并发名额。约 31 分钟内多次采样未见进展，任务最终在 3,600 秒时被终止。'},
    {id:'wakeup',kind:'源码',label:'进入唤醒函数之后',url:streamCode+'workers/rollout/vllm_rollout/vllm_async_server.py#L833-L852',
      body:'vllm_async_server.py · 833–852 行节选\nasync def wake_up(self, tags: list[str] | None = None):\n    …\n    await self.engine.wake_up(tags=tags or self._get_wake_up_tags())\n\n这是调用已进入函数后的一个分支。'},
  ],
  required:['log','code'],
  causes:[
    ['batch','把整批 2,048 份都当作每个副本同时执行的数量，判断引擎超载。','整批总数无法推算单个副本同一时刻正在处理的份数。'],
    ['starve','生成调用可能占满共享入口。服务在等唤醒，唤醒也在等入口。','现场状态支持这一假设，还要用压力对照验证。'],
    ['network','唤醒已进入引擎，只是网络传模型太慢。','先检查调用是否已进入唤醒函数。等待调度和传输慢需要不同证据。'],
  ],
  cause:'starve',
  lab:'一个副本有 8 个共享名额。服务暂停时，14 份生成请求先到，进门的请求占位等唤醒。唤醒随后到达，需要 1 个空位和 1 拍。唤醒结束后每拍开始时补满入口，拍末完成的请求离开。拍是模拟时间单位。只改一项，使暂停后 3 拍内交齐 14 份。另测一次无暂停的对照。',
  controls:admission,
  run(config){
    const {completed,tick,normal,free,trace}=simulateCalls(config);
    return {metrics:[['开始时空位',free+' 个'],['暂停后完成',completed+' / 14 份'],['暂停后用时',tick+' 拍'],['无暂停用时',normal+' 拍']],trace};
  },
  accept(config){
    if(!oneChange(admission,config))return false;
    const {completed,tick}=simulateCalls(config);
    return completed===14&&tick<=3;
  },
  fixes:[
    ['delay','保持共享入口不变，延长监控超时时间。','如果调用相互等待，多等也腾不出名额。'],
    ['engine','只缩小引擎同时计算的序列数，入口仍照常接收调用。','能同时算几份和能进来等的调用数，是两笔不同的账。'],
    ['reserve','在每个副本入口前限制生成调用数量，含重试；多余的留在外面，给唤醒留余量。','需要覆盖所有请求路径，完成或取消后都要归还名额。'],
  ],
  fix:'reserve',
  checks:[
    ['saturate','固定题量反复压满入口并暂停，记录各副本占位、唤醒等待和交卷数。卡住或漏卷就回滚。','同时验证任务能推进、交卷完整和正常负载吞吐。'],
    ['small','改用一个请求，不暂停服务，确认它能写完。','没有重现并发高且服务暂停的条件。'],
    ['speed','只统计每秒生成多少词元，峰值提高就上线。','峰值不能证明每次暂停后服务都能恢复。'],
  ],
  check:'saturate',
  hints:['先把整批任务数、进门等待数和正在执行数分开。','看唤醒有没有进入函数，再算入口的总上限。加上余量是否就给控制调用留了专座？','先为唤醒腾出一个名额。余下两拍每拍至少要完成几份？'],
  debrief:'历史版本取 1,000 与 256 + 16 的较大值，得到一个共享上限。现场记录支持入口拥堵的假设，未测出每个副本的实际占位。模拟中让 7 个请求先进门，唤醒用 1 拍，接着两拍各交 7 份。后续上游增加了可配置的并发上限。实机仍需测每个副本的峰值、控制延迟和正常负载吞吐。',
};

// Three completed steps in a longer run, then a crash before step 4.
// The legacy FSDP stand-in writes shards synchronously but never a tracker.
// The simulator models auto discovery only, not deserialization or replay.
function simulateResume(config){
  if(!valid(saving,config))throw new RangeError('请检查保存方式、间隔和读档方式。');
  const interval={one:1,two:2,three:3}[config.every];
  const folders=[];
  let tracker=null;
  const log=[];
  for(let step=1;step<=3;step++){
    if(step%interval!==0)continue;
    folders.push(step);
    if(config.mode==='sync')tracker=step;
    log.push('第 '+step+' 步　已写 global_step_'+step+'，索引'+(tracker===null?'缺失':'指向 '+tracker)+'。');
  }
  const found=config.resume==='auto'&&folders.includes(tracker)?tracker:0;
  log.push('中断后重启　'+(config.resume==='disable'?'跳过查找':found?'找到 global_step_'+found:'查找返回 None')+'。');
  log.push('假设文件可读，下一步将执行第 '+(found+1)+' 步。');
  return {folders,tracker,found,trace:log.join('\n')};
}

const restore={
  id:'restore',
  title:'第 3 步明明存了，重启却回到起点',
  brief:'训练采用 FSDP，把模型分给多张卡保存。重启时要求自动续跑，程序却准备从头训练。请找出同一次保存与查找的输出，以及决定训练器是否写索引的源码。你要避免下一次故障丢进度，同时保护这次留下的文件。',
  source:'verl #7952 · 自动续跑复现',
  url:restoreUrl,
  scope:'原帖在 CPU 上执行历史版本 23a341e3 的 v0 训练器保存和查找函数，用模拟写入器创建占位文件。没有加载真实模型。索引是记录最近存档步号的小文件。实验推演的对象是之后的新运行。',
  evidence:[
    {id:'log',kind:'日志',label:'保存后查找输出',url:restoreUrl,
      body:'上游 CPU 复现实录摘记\nstrategy=fsdp\nasync_save=True\n目录内容　global_step_3\nlatest_checkpointed_iteration.txt　不存在\nfind_latest_ckpt_path 返回 None\n\n这是同一次运行，保存和查找使用同一空目录起步。'},
    {id:'config',kind:'配置',label:'后端的功能说明',url:restoreCode+'trainer/config/config.py#L34-L49',
      body:'config.py · 37、49 行释义\n该版本的异步存档只为 Megatron 实现，默认关闭。FSDP 复现中写入器同步写分片，不负责更新索引。'},
    {id:'lookup',kind:'源码',label:'重启后查找存档',url:restoreCode+'utils/checkpoint/checkpoint_manager.py#L238-L252',
      body:'checkpoint_manager.py · 238–252 行节选\ntracker_file = get_checkpoint_tracker_filename(path)\nif not os.path.exists(tracker_file):\n    …\n    return None\n\n找到索引后才会读里面的数字，拼出目录名并检查目录是否存在。'},
    {id:'environment',kind:'日志',label:'运行环境记录',url:restoreUrl,
      body:'原帖复现环境摘要\nmacOS · Python 3.12\nPyTorch 2.14 CPU\n未安装 transfer_queue，复现实验走 v0 训练路径。'},
    {id:'code',kind:'源码',label:'写入数据后的控制流',url:restoreCode+'trainer/ppo/ray_trainer.py#L1030-L1050',
      body:'ray_trainer.py · 1030–1050 行释义\n先保存数据读取位置。\n若配置中 async_save 为真，打印跳过索引写入的消息，然后返回。\n其余情况继续执行第 1049–1050 行\nwith open(local_latest_checkpointed_iteration, "w") as f:\n    f.write(str(self.global_steps))'},
  ],
  required:['log','code'],
  causes:[
    ['absent','存档目录根本没写出，程序在写任何文件之前就中断。','检查保存后列出的目录。目录能说明有过写入，但还不能证明能加载。'],
    ['reader','自动恢复会扫描所有目录，选错了排序最前的一份。','沿查找函数确认它靠什么取得步号。没有发现按目录名排序的步骤。'],
    ['tracker','训练器跳过写索引，复现中的 FSDP 写入器也没接手。自动查找因而找不到目录。','保存文件和让恢复逻辑发现它是两件事。'],
  ],
  cause:'tracker',
  lab:'在这个历史版本的 FSDP 模型中，每次从空目录开始一次长训练。到达保存间隔时写入存档，第 3 步结束后突然中断，不额外保存。仅改一项，要求重启时自动找到第 3 步，下一次执行第 4 步。模拟假设磁盘可写且分片可读，不动原工单目录。',
  controls:saving,
  run(config){
    const {folders,tracker,found,trace}=simulateResume(config);
    return {metrics:[['存档次数',folders.length+' 次'],['索引步号',tracker===null?'无':String(tracker)],['读档方式',config.resume==='auto'?'自动':'禁用'],['下次执行','第 '+(found+1)+' 步']],trace};
  },
  accept(config){
    return oneChange(saving,config)&&simulateResume(config).found===3;
  },
  fixes:[
    ['sync','先隔离旧目录，在副本核验分片和状态。后续运行关闭不支持的异步保存，保留自动查找。','旧存档要在副本上验证能否显式载入。改变设置不会替过去补写索引。'],
    ['often','以后每一步都保存，保持原来的保存模式。','增加目录数量不能保证自动查找能读到步号。'],
    ['force','看到最大步号就直接改原索引，指向那个目录继续训练。','目录名无法证明各分片和训练状态完整，先保留现场并隔离验证。'],
  ],
  fix:'sync',
  checks:[
    ['exists','只检查第 3 步目录存在，存在就继续上线。','原故障本来就有目录。需要验证自动发现和真实恢复。'],
    ['reload','隔离重启，核对索引、分片、优化器和数据位置。对照连续训练第 4 步，若漏题或重做就停写回滚。','要从自动发现一直检查到首次有效更新。'],
    ['manual','手动指定存档能加载一次，就认为自动续跑已经正常。','手动选路径会绕开出问题的自动发现入口。'],
  ],
  check:'reload',
  hints:['有目录、能找到目录、能从里面加载参数，分别需要哪些证据？','从恢复函数返回 None 往前找，判断它先查目录还是先查一份小文件。','检查保存函数提前返回后，FSDP 写入器有没有接管剩下的工作。试试只改变保存方式。'],
  debrief:'在这版复现中，训练器以为写入器稍后会写索引，FSDP 写入器却只保存分片。关闭异步保存后，新运行能找到第 3 步。旧目录仍需保护，先在副本验证文件完整性与显式加载。真实续跑还要对照优化器、随机状态和下一批题号。能找到目录只通过了第一道检查。',
};

export const cases=[stream,restore];
