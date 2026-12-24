import {sourceURL} from '../verlProject/sourceTrail.js';
import {replay} from '../engineer/incidents.js';

// Compact, lossless representation of the answers in the first volume.
// Each row has eight targets and sixteen recorded decisions. A zero means
// that the CPU policy submitted the target plus one. CI checks every entry.
export const training=[
  [[68,88,108,128,148,168,91,111],'1001110011010110'],
  [[131,151,171,191,114,134,154,174],'0011000111111100'],
  [[194,214,137,157,177,197,217,140],'1111111011010101'],
  [[160,180,200,220,240,163,183,203],'1111110001111110'],
  [[223,243,263,186,206,226,246,266],'1100101101011111'],
  [[189,209,229,249,269,289,212,232],'0011111111101111'],
];
const guards=[
  ['#### 68.','68',1],
  ['#### 6.8','6.8',1],
  ['#### 6.8','68',0],
  ['#### 69。我检查了 68 次。','68',0],
  ['#### 68..','68',0],
];
const valid=(ticket,config)=>ticket.controls.every(([key,,options])=>options.some(([id])=>config?.[key]===id));
function testScorer({parser,cleanup,sample}){
  function judge(output,goal){
    const token=replay(output)[parser].token;
    if(token===null)return 0;
    let value=token;
    if(cleanup==='suffix'&&/^-?\d+(?:\.\d+)?\.$/.test(token))value=token.slice(0,-1);
    if(cleanup==='all')value=token.replaceAll('.','');
    return Number(value===goal);
  }
  let hits=0,different=0;
  for(const [goals,decisions] of training){
    goals.forEach((goal,i)=>{
      const scores=[0,1].map(k=>{
        const end=sample==='mixed'&&k===1?'.':'';
        const n=goal+Number(decisions[2*i+k]==='0');
        return judge('#### '+n+end,String(goal));
      });
      hits+=scores[0]+scores[1];
      different+=Number(scores[0]!==scores[1]);
    });
  }
  const tests=guards.map(([text,target])=>judge(text,target));
  const passed=tests.filter((value,i)=>value===guards[i][2]).length;
  return {hits,different,passed,tests};
}

const signal={
  id:'signal',title:'加法助手的训练分数突然变了',
  brief:'交班后，96 份训练答卷的判对数从 66 降到 31。同题两份答案得分不同，叫有分差的组，这样的组反而从 16 增到 31。找出同题两份的复判记录和判分程序的比较逻辑，解释为何数据没少，信号却变了。',
  source:'verl #9205 · GSM8K 数学题评分',url:'https://github.com/verl-project/verl/issues/9205',
  scope:'96 份答卷取自第一卷六步 CPU 实验。参照工单，只改变每题第二份的排版，用 verl c147f56 的评分函数复判。这里重放的是教学实验，未重新训练模型。',
  evidence:[
    {id:'raw',label:'第一卷 · 第 1 步存档',kind:'日志',
      body:'CPU 训练实录摘编\n收到 16 份，取回缺件后唯一编号 16 个。\n答对 9 份，有分差的组 5 个。\n六步共 48 题，每题答两次。\n原始答案只会给出正确数字或多报 1。',
      url:'https://njuyaolinxia-design.github.io/AgenticRL/labs/pairs-events.jsonl'},
    {id:'log',label:'值班记录 · 第 3 题',kind:'日志',url:'https://njuyaolinxia-design.github.io/AgenticRL/labs/punctuation.py',
      body:'固定版复判实录 · 第 1 步第 3 题\n23 + 85，标准答案为 "108"。\nE 交卷 "#### 108"\n取出 "108"　得 1 分\nF 交卷 "#### 108."\n取出 "108."　得 0 分\n两份使用相同的严格规则。'},
    {id:'group',label:'组内比较',kind:'源码',
      body:'core_algos.py · 第 351 至 359 行节选\nid2mean[idx] = torch.mean(scores_tensor)\n每份得分减去同组均分后，再按设置决定是否缩放。两份原本都是 1 分时，都与平均分持平。',
      url:sourceURL('trainer/ppo/core_algos.py',351,359)},
    {id:'code',label:'判卷器的两处断点',kind:'源码',
      body:'gsm8k.py · 第 31、69 行\nsolutions = re.findall("#### (\\\\-?[0-9\\\\.\\\\,]+)", solution_str)\n…\nif answer == ground_truth:\n\n第一行寻找答案，最后一行比较提取值与标准答案。两者都是文本。',
      url:sourceURL('experimental/reward_loop/reward_score/gsm8k.py',29,72)},
  ],
  required:['log','code'],
  causes:[
    ['missing','少了一批工具回信，系统把缺失项当成了零分。','原来重复的回信已处理。查看本次复判里真正交出的两段文字。'],
    ['punct','提取出的文字带有句号，与标准答案逐字比较时不相等。','同题两份的数字相同，严格规则读出的文字不同。'],
    ['mean','组内求平均时把一份原始得分改成了零分。','组内比较用的是已经产生的分数，先找出哪一步首次出现不同。'],
  ],
  cause:'punct',
  lab:'固定 96 份故障答卷，保留严格规则。让判对数与分差组数回到原来的 66 和 16，同时通过 5 个额外样本。额外样本只允许合法整数或小数末尾多一个英文句号，连写两点仍算错。每个样本单独核对，不能只比较总分。',
  controls:[
    ['parser','取答案方式',[['strict','严格 · 找 #### 后的数字'],['flexible','宽松 · 取最后一个数字']]],
    ['cleanup','提取后怎样处理',[['raw','按原样比较'],['all','删掉所有英文点号'],['suffix','仅去掉合法数字末尾的单个句号']]],
    ['sample','复判输入',[['mixed','故障答卷'],['original','换回第一卷原卷']]],
  ],
  run(config){
    if(!valid(signal,config))throw new RangeError('检查取数方式、处理规则和输入样本。');
    const {hits,different,passed,tests}=testScorer(config);
    return {metrics:[['判对',hits+'/96 份'],['有分差',different+'/48 组'],['额外样本',passed+'/5 通过']],
      trace:guards.map(([text,target,goal],i)=>text+'　标准 '+target+'\n预期 '+goal+' 分，实得 '+tests[i]+' 分').join('\n')};
  },
  accept(config){
    if(!valid(signal,config))return false;
    const {hits,different,passed}=testScorer(config);
    return config.parser==='strict'&&config.sample==='mixed'&&hits===66&&different===16&&passed===guards.length;
  },
  fixes:[
    ['prompt','改提示词要求模型重写所有答案，用新答案替掉故障批次。','换了答案无法验证旧卷的误判是否修复，原始证据也会丢失。'],
    ['strip','对答案和标准答案都删掉所有英文点号再比较。','6.8 与 68 会变成相同文字，小数题可能被误奖。'],
    ['normalize','保留原卷与原分，在严格取数后只去掉完整数字后单个句号，新分另存一列。','保留原始文本，分开保存新旧规则得分，便于检查与撤回。'],
  ],
  fix:'normalize',
  checks:[
    ['total','只要 96 份里判对数回到 66 就直接上线。','误奖和漏判可能抵消，还要看逐份得分及小数反例。'],
    ['shadow','新旧版本并行复判，逐题核对改分、小数和真错答。若出现误奖，停用新规则并保留原分。','先逐份验证，再决定是否切换。'],
    ['signal','只要分差组数更多就替换旧规则，少了再撤回。','判卷错误也能让两份正确答案出现分差。'],
  ],
  check:'shadow',
  hints:['对照同一道题的两份原文和判卷器读出的文字。','比较第 3 题 E、F。程序取出的是数字还是一串文字？','保留原始故障批次。试试怎样处理结尾，才能同时保住 6.8 与 68 的区别。'],
  debrief:'同题两份都算出 108。严格规则把 F 的句号也读进来，逐字比较就成了 1 分对 0 分。于是模型可能被鼓励去学格式差别。把合法数字后的单个句号去掉，96 份复判回到 66 份正确、16 组有分差。这个修复只针对约定的数字格式。生产中还要抽查争议答案，并验证旧题集成绩是否仍可比较。',
};

function staticBatch({prompts,copies,cards}){
  const devices=2*Number(cards);
  const attempts=Number(prompts)*Number(copies);
  const rest=attempts%devices;
  const each=Math.floor(attempts/devices);
  return {devices,attempts,rest,each};
}
const memory={
  id:'memory',title:'双机训练还没开始就退出了',
  brief:'两台机器已经分配好，第一步训练却没有开始。找出本次启动被拦下的报错和对应的校验代码。保留每题回答数和卡数，重新安排批次，给出能小规模复测的设置。',
  source:'verl #8793 · 双机批量检查',url:'https://github.com/verl-project/verl/issues/8793',
  scope:'工单给出配置和报错示例。下方按 verl c147f56 静态批量检查中的 FSDP 分支复算。FSDP 把模型状态分给多张卡。每卡负载上限为题设。这里只验证一条启动条件，未启动 GPU。',
  evidence:[
    {id:'topology',label:'启动参数快照',kind:'日志',url:'https://github.com/verl-project/verl/issues/8793',
      body:'按工单整理\n每台显卡数 n_gpus_per_node = 3\n机器数 nnodes = 2\n每批题量 train_batch_size = 4\n每题回答数 rollout.n = 2\n静态分批，FSDP。'},
    {id:'log',label:'启动记录末行',kind:'日志',url:'https://github.com/verl-project/verl/issues/8793',
      body:'工单原始报错\nAssertionError: real_train_batch_size (8) must be divisible by minimal possible batch size (6)\n\nAssertionError 表示一项必要条件没有满足。'},
    {id:'code',label:'启动前的配置检查',kind:'源码',
      body:'trainer/utils/config.py · 第 135、154、157、158 行\nn_gpus = config.trainer.n_gpus_per_node * config.trainer.nnodes\n…\nminimal_bsz = n_gpus\n…\nreal_train_batch_size = config.data.train_batch_size * config.actor_rollout_ref.rollout.n\nassert real_train_batch_size % minimal_bsz == 0, (\n\n% 取除法余数。这里摘的是静态、非 Megatron 分支。',
      url:sourceURL('trainer/utils/config.py',134,161)},
    {id:'sync',label:'参数同步前的检查',kind:'源码',
      body:'trainer_base.py · 第 644 行\nassert train_batch_size % self.parameter_sync_step == 0, (\n\n这是另一处整除检查。训练步开始时，检查题量能否按同步间隔分开。本练习将该间隔固定为 1。',
      url:sourceURL('trainer/ppo/v1/trainer_base.py',642,648)},
  ],
  required:['log','code'],
  causes:[
    ['synchronization','每批题量无法整分给同步间隔，训练步因此报错。','这项检查用题量和同步间隔。报错中的字段名和数字能否对应？'],
    ['oom','一张卡已用完显存，必须先减少每题回答数。','上限用于筛选新方案。工单这条报错能证明已经申请显存失败吗？'],
    ['remainder','实际答卷总量与静态分批要求不匹配，无法均分给六张卡。','静态分批检查在启动前计算答卷总量和最小批量。'],
  ],
  cause:'remainder',
  lab:'两台机器都保留，每台用满 3 张卡，每题仍答 2 次。每批至少 4 道题，不能丢弃或复制答卷。本次给每张卡的预算上限是每批 2 份。要求能均分且不超出预算。这个上限是题设，不能由报错推出。',
  controls:[
    ['prompts','每批题量',[['4','4 道'],['6','6 道'],['9','9 道']]],
    ['copies','每题回答数',[['2','2 份'],['3','3 份']]],
    ['cards','每台用于训练的卡',[['3','3 张'],['2','2 张']]],
  ],
  run(config){
    if(!valid(memory,config))throw new RangeError('检查题量、回答数和每台卡数。');
    const {devices,attempts,rest,each}=staticBatch(config);
    const status=rest?'启动检查未通过':each>2?'通过整除，超出预算':'通过整除，未超预算';
    return {metrics:[['答卷总量',attempts+' 份'],['训练卡',devices+' 张'],['均分余数',rest+' 份']],
      trace:config.prompts+' × '+config.copies+' = '+attempts+' 份\n'+attempts+' ÷ '+devices+' = '+each+'，余 '+rest+'\n'+
        (rest?'未分配，仍有 '+rest+' 份无法均分。':'每卡 '+each+' 份，上限 2 份。')+'\n'+status};
  },
  accept(config){
    if(!valid(memory,config))return false;
    const {rest,each}=staticBatch(config);
    return config.copies==='2'&&config.cards==='3'&&Number(config.prompts)>=4&&rest===0&&each<=2;
  },
  fixes:[
    ['six','把 data.train_batch_size 调到 6。保持每题两份和两机各三卡。','共 12 份，恰好每卡 2 份。'],
    ['three','题量保持 4，把 rollout.n 改为 3。','也能均分，但每题生成的份数改变了，不能直接比较同样的题组。'],
    ['smaller','每台只用两张卡，维持每批 4 题。','能通过这条整除检查，但没有按委托用满六卡。'],
  ],
  fix:'six',
  checks:[
    ['skip','关掉启动条件检查，只看最后有没有生成存档。','跳过检查可能把批量问题推迟到实际更新时才暴露。'],
    ['probe','留一份原配置复现报错。新配置试跑一步，核对两两成组、无缺重、各卡峰值和更新次数，异常时停跑并撤销改动。','还要复测每张卡的实际压力，不能根据这行断言保证训练全程稳定。'],
    ['print','配置打印出 12 份就直接启动整晚训练。','生成条数满足条件，不代表硬件、优化器小批或运行时数据一定正确。'],
  ],
  check:'probe',
  hints:['启动记录中是哪两个数在做检查？分别是什么单位？','每批题量乘每题回答数才是实际份数。再算两台机器合起来有几张卡。','比较 8、12、18 份均分给 6 张卡后，每卡份数和余数是否都符合约束。'],
  debrief:'第一道检查按答卷数计算。4 题各答 2 次得到 8 份，分给 6 张卡余 2 份。保留每题两份，改成 6 题，就能每卡分到 2 份。9 题也能均分，但超出本题预算。实际工作还要核对优化器小批、词元长度与每卡峰值，并记录每次更新样本量的变化。使用其他并行后端或动态分批时，须重新查对应路径。',
};

export const cases=[signal,memory];
