// A location's position is expressed as a percentage of eight-realms.webp.
// Each exercise is deterministic. No learner data or runtime model calls.
export const regions=[
  {
    id:'ferry', place:'问津渡', skill:'强化学习', spirit:'引路锦鲤', pos:[19,84], title:'雾中第一桨',
    reward:'观水印', power:'去百工坊查水账，追踪第 24 份补丁。',
    tool:'先分清看到的、选择的和得到的分数，再连成一步。',
    modules:[1,2,4,5,6,9], journey:[1,2,3,4,5,6], systems:[], chapters:[], frameworks:[],
    link:['回到入门第一关','/journey/1/'],
    story:'雾封渡口，锦鲤只肯为会看水势的人引路。划两桨过江，再看看写代码的 AI 怎样走出这两步。',
    moves:['雾中掌舵', '重排航簿', '换船试法'],
  },
  {
    id:'mill', place:'百工坊', skill:'训练流水线', spirit:'水车灵獭', pos:[50,88], title:'水车停不下来',
    reward:'疏流印', power:'在归档塔验印，在问道峰核算有效吞吐。',
    tool:'先算每秒多出多少。要消掉旧积压，流入还得低于处理能力。',
    modules:[7,8], journey:[], systems:[1,2,3], chapters:[], frameworks:['transferqueue','openrlhf'],
    link:['自己调一次队列','/systems/3/'],
    story:'灵獭把水车越摇越快，待训练的答卷却越堆越高。接管水闸，再找出第 24 份补丁去了哪一批。',
    moves:['预判积压', '调闸清仓', '追踪补丁'],
  },
  {
    id:'kiln', place:'赤炉山', skill:'显存与推理', spirit:'吞火狻猊', pos:[83,82], title:'多一字就爆炉',
    reward:'量炉印', power:'去云枢关核对两个模型副本的就绪时刻。',
    tool:'给每条请求按整页向上取整，再用可用显存除以单条占用。',
    modules:[10,11,12], journey:[], systems:[4], chapters:['hardware','parallel','inference'], frameworks:[],
    link:['操作 KV 缓存估算器','/docs/advanced/inference/'],
    story:'炉火只够容下固定的缓存。替狻猊算一笔显存账，看看多写一个字会挤掉几条请求。',
    moves:['试装缓存', '一字之差'],
    fights:[
      {q:'炉中只剩 2048 MiB 给推理缓存。每条请求存 2048 个词元，占 128 页，每页 2 MiB。各条不共享，最多同时放几条？',
       sim:'cache',pages:128,min:1,max:12,initial:5,unit:' 条',answer:8,button:'试装缓存',
       result:['炉内还能放。每条只占 256 MiB。','超出显存预算。试着减少并发。','每条 256 MiB，8 条刚好。这里估算的是能放下几条，速度还得另测。']},
      {q:'每条只多 1 个词元，却要各自新开一整页。每条变成 129 页，显存预算不变。现在最多放几条？',
       sim:'cache',pages:129,min:1,max:12,initial:8,unit:' 条',answer:7,button:'再次试装',
       result:['仍有空位。每条 258 MiB，还能再放。','仅 8 条就要 2064 MiB。即使新页只用一个位置，也按整页占用。','最多 7 条，共占 1806 MiB。余下的 242 MiB 不够再放一条。']},
    ],
  },
  {
    id:'gate', place:'云枢关', skill:'异步调度', spirit:'传信仙鹤', pos:[84,45],title:'双关换令',
    reward:'验令印', power:'去明镜湖查验判分回执，分清缺失和零分。',
    tool:'区分计划发布、可接单和实际执行。用请求编号找执行端回执。',
    modules:[13,14,15],journey:[],systems:[5],chapters:['hybrid','async'],frameworks:['areal','slime','laminar'],
    link:['试着切换两份权重','/systems/5/'],
    story:'仙鹤衔来新令，关口却还在用旧印。查清请求发给了谁，又是哪一版模型真正作答。',
    moves:['双关放行', '核对回执'],
    fights:[
      {q:'新模型 v8 的两个副本，甲在第 2 秒装好，乙在第 5 秒装好。约定两边都就绪才能发单。第 3 秒来了一单，要求 v8。',
       options:['派给甲','派给乙','排队等待'],answer:2,
       result:['甲已装好，但两边还没共同放行。','乙仍在加载，要到第 5 秒才就绪。','等到第 5 秒。若换成各自就绪就放行，甲会更早接单。']},
      {q:'两边都已放行。请求写着要 v8，生成结果却回报实际用了 v7。这个批次只收 v8，怎么办？',
       options:['按目标版本收下','隔离并核对回执','把版本号改成 v8'],answer:1,
       result:['下单时的要求不能证明生成时用了哪版。','保留异常证据，把该条排除在本批之外。按请求号检查路由、加载和实际版本。','改标签不能改变已经生成答案的模型。']},
    ],
  },
  {
    id:'lake',place:'明镜湖',skill:'算法与数值',spirit:'镜中灵狐',pos:[49.5,53],title:'镜里多了一分',
    reward:'明辨印', power:'去竹隐林辨认丢失的回信。',
    tool:'缺失判分先留空并查原因。核对参与比较的整组数据和分母。',
    modules:[3,8,9],journey:[5],systems:[2],chapters:['objectives','mismatch'],frameworks:['rllm'],
    link:['拆开 GRPO 目标','/docs/advanced/objectives/'],
    story:'一份答卷迟迟没有分数，灵狐把空白变成了零。找出其他三份卷的成绩为何也跟着变了。',
    moves:['照见均值', '追回原卷'],
    fights:[
      {q:'灵狐摆出同题四份卷。三份确定得 1 分，另一份判分超时。若超时那份也答对了，完整成绩里第一份比平均分高多少？',
       options:['0 分','0.25 分','1 分'],answer:0,
       result:['四份都是 1，均值也是 1。这里只看组内居中这一步。','给超时填 0 才会让均值降到 0.75。','1 是原始分，题目还要减去均值。']},
      {q:'若误填 0，第一份比均值高出 0.25。手上有原卷，同一版判题能安全重跑。如何查清这个差值？',
       options:['算完再跳过超时卷','重评原卷，再算整组','让 AI 另写一份'],answer:1,
       result:['第一份的差值已经受影响。跳过一份不会自动重算。','保留原回答，补到可信分数后重算。若仍超时，要单列未判定。','重写会换掉待查的原答案。']},
    ],
  },
  {
    id:'bamboo',place:'竹隐林',skill:'工具与沙箱',spirit:'竹叶青',pos:[18.5,55],title:'竹简上的第二笔',
    reward:'查账印', power:'在归档塔同时查本地工作区和外部原账。',
    tool:'为一次操作保留稳定编号。先确认外部结果，再决定重试或隔离。',
    modules:[16,17,18],journey:[],systems:[1,6],chapters:['sandbox'],frameworks:['uni-agent','roll','belayer'],
    link:['读懂工具执行边界','/docs/advanced/sandbox/'],
    story:'竹简上的回信丢了，工具可能已经写下了一笔。换一间干净的屋子，能让旧账消失吗？',
    moves:['追查超时', '重建沙箱'],
    fights:[
      {q:'AI 让工具在共享账簿追加一行，编号为竹 17。工具超时，账簿不会自动去重。现在先做什么？',
       options:['立即再写一行','按竹 17 查原账','换个编号再写'],answer:1,
       result:['工具可能已写入，只是回信丢了。重写可能多一行。','查到可信的同编号成功记录就复用结果。仍查不清时先隔离，避免重复写。','新编号更难认出这是同一次操作。']},
      {q:'换了一台干净的沙箱。旧工作区没有留下文件，外部账簿暂时也查不到。现在能确定什么？',
       options:['上次肯定没写','账簿已自动回滚','外部结果仍未知'],answer:2,
       result:['新工作区看不到旧文件，不能证明外部没写。','重建本地沙箱不保证外部账簿也回滚。','先挂起有副作用的重试。恢复工作区和确认外部写入是两件事。']},
    ],
  },
  {
    id:'tower',place:'归档塔',skill:'故障恢复',spirit:'窃印雷鸦',pos:[21,24],title:'失落的交卷印',
    reward:'复卷印', power:'去赤炉山逐页核对显存预算。',
    tool:'分开查轨迹、完成标记、整组状态和外部副作用。这里数的是补发请求。',
    modules:[19,20],journey:[],systems:[6],chapters:['observability','recovery'],frameworks:['verl','agent-lightning'],
    link:['查两版 verl 源码','/docs/labs/verl-reissue/'],
    story:'雷鸦卷走交卷印，训练突然中断。对照两版 verl，决定该补发多少请求，再防一次重复写入。',
    moves:['辨认交卷印', '窃印雷击', '整组查验', '隐藏招 · 重复写'],
  },
  {
    id:'peak',place:'问道峰',skill:'实战与复现',spirit:'守峰白龙',pos:[63,20.5],title:'白龙的验收单',
    reward:'求证印', power:'回问津渡追查每一桨留下的凭据。',
    tool:'先保证口径一致，再比有效吞吐。把版本、重复测量、异常和回滚步骤都交给复验者。',
    modules:[19,20,21,22],journey:[6],systems:[4,6],chapters:['capstone'],frameworks:[],
    link:['查看双卡综合实验','/docs/advanced/capstone/'],
    story:'白龙收到了两份提速报告。剔除不能用于训练的样本，替它挑出经得起复验的结论。',
    moves:['验收吞吐', '复验报告'],
    fights:[
      {q:'模拟验收。机器和题目相同。旧版 20 秒产出 100 份可训练样本。新版 16 秒产出 120 份，其中 48 份因版本过旧被拒。谁的有效吞吐更高？',
       options:['旧版','新版','一样高'],answer:0,
       result:['旧版每秒 5 份，新版只有 72 ÷ 16 = 4.5 份。加快生成也可能让更多样本过期。','每秒 7.5 份是生成速度。先扣掉 48 份过期样本。','同一套题也可能产生不同的有效样本数。']},
      {q:'调低并发后，有一次测到每秒 5.3 份。你会交哪份报告，供另一位工程师复验？',
       options:['只保留最快的一次','固定负载，多次对照并附回滚方式','再换一批简单题'],answer:1,
       result:['最快一次可能来自波动，保留全部原始记录。','再附版本、实际调用回执、质量与异常率。模拟验收结束，真机实验需要单独复现。','换题同时改变了工作量，难以解释原因。']},
    ],
  },
];

export const rank=seals=>['凡人','炼气','筑基','结丹','结丹','元婴','元婴','化神','问道'][seals];

// One extra piece of evidence for each move. Seals change the way a hint
// is introduced, never the information available to a first-time visitor.
export const clues={
  ferry:['看清深水区再动桨。绕过礁石后，还要朝渡口靠岸。','先挑出掌舵者主动做的事。剩下两条，一条描述水势，一条是分数。','谁在发消息？AI 发出的指令是动作，收到的新情况叫观察，评分才是奖励。'],
  mill:['每秒积压 = 每秒送入 − 每秒批完。再乘经过的秒数。','要在 20 秒消掉 40 份，水车每秒要给旧卷留几个位置？','把每秒可用的 8 个位置依次编号。第二批用到 16 号，下一批从几号开始？'],
  kiln:['把剩余空间除以单条占用。想想再多放一条会怎样。','每条多占 2 MiB。把数量调小，直到不溢出，看看剩下的还能否多放一条。'],
  gate:['甲先过关还不够，这次要求两边一起开门。','先查实际返回的版本，再看它能否参加指定版本的训练。'],
  lake:['如果四份得分完全相同，有哪一份超过平均水平吗？','保住同一份答案，只补缺失的判分。组内其他人的分数也受均值影响。'],
  bamboo:['一次超时可能发生在写入前，也可能发生在写入后。找能区分两者的证据。','沙箱里的文件和外部账簿保存在不同地方。哪一边得到了验证？'],
  tower:['只有带印的卷能确认完成。进行中的一组，要补齐剩余数量。','试着只数有效印，把所有笔迹都遮住。','先查整组状态。整组完成就不再发，否则按有效印计算。','找同一操作编号的外部回执。重建工作区不会撤销外部写入。'],
  peak:['只比较每秒能用于训练的样本。旧版看 100 ÷ 20，新版先从 120 里减掉被拒的。','别人需要在相同条件下复测，也需要知道改动失效时怎么回去。'],
};

// The first three stops form a short path through one agent's lifecycle.
export const route=['ferry','mill','tower','kiln','gate','lake','bamboo','peak'];
export const byId=id=>regions.find(r=>r.id===id);
export const totalMoves=regions.reduce((n,r)=>n+r.moves.length,0);

export function forecast(task,n){
  const used=task.pages*2*n,free=2048-used;
  return [used+' / 2048 MiB',(free<0?'超出 ':'剩余 ')+Math.abs(free)+' MiB',used/2048];
}

export function evaluate(task,value){
  const valid=Number.isInteger(value)&&(task.sim?value>=task.min&&value<=task.max:value>=0&&value<task.options.length);
  if(!valid)throw new RangeError('Invalid trial response');
  const ok=value===task.answer;
  const index=task.sim?(ok?2:(value<task.answer?0:1)):value;
  return {ok,feedback:task.result[index]};
}
