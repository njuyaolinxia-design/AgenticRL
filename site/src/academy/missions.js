// Stable names stored in the local journal. A world seal is independent of a work ticket.
export const missions=[
  {id:'queue',realm:'mill',place:'百工坊',name:'队列积压',title:'修复训练队列积压',
    task:'从日志找出积压原因，调整速度，用新数据检验方案。',
    question:'每秒交来 12 份答案，训练只能用掉 8 份。怎么清掉积压？'},
  {id:'oom',realm:'kiln',place:'赤炉山',name:'显存不足',title:'让显卡装得下训练任务',
    task:'分摊模型，减小每批用量，让一次更新仍能学够指定份数。',
    question:'显卡放不下 4 份，分两次各学 2 份行吗？'},
  {id:'weights',realm:'gate',place:'云枢关',name:'模型版本',title:'找出还在用旧模型的机器',
    task:'核对实际作答的版本，修好机器，筛出还能用的答案。',
    question:'三台机器都收到了新模型，为什么还有旧版本的答卷？'},
  {id:'recovery',realm:'tower',place:'归档塔',name:'中断恢复',title:'让中断的千卡训练接着跑',
    task:'找出最近一次完整存档，算出下一包编号和需要重算的包数。',
    question:'训练突然停了。从哪份存档继续，才不会漏掉数据？'},
  {id:'grpo',realm:'lake',place:'明镜湖',name:'学 GRPO',title:'手写简化版 GRPO',skill:'训练',
    task:'给四份答案打分，观察模型怎样改变下一次选择。',
    question:'同一道题练六组，为什么给满分反而学不会？'},
  {id:'verl',realm:'bamboo',place:'竹隐林',name:'改 verl',title:'动手改一处 verl 源码',skill:'源码',
    task:'同样的分数算出两个结果，怎样修改代码又保留旧行为？',
    question:'明明都是两份对、两份错，为什么 verl 算出的优势不同？'},
  {id:'platform',realm:'peak',place:'问道峰',name:'平台设计',title:'设计一套训练平台',skill:'设计',
    task:'分配显卡，安排发题速度，模拟掉线并交付设计方案。',
    question:'训练中掉了一张卡，怎样调整发题速度，让队伍不再变长？'},
].map((m,i)=>({...m,number:i+1,label:'宗门任务'+'一二三四五六七'[i],path:i===0?'/missions/':'/missions/'+m.id+'/'}));

export const nextMission=evidence=>missions.find(m=>!evidence[m.id]);
