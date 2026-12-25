// One ordered syllabus, independent of which daily card was opened most recently.
// A lesson can serve several concepts. Each one has a concrete observation to make.
export const strands=[
  ['j1','ferry','认清一次决定','j1.0 j1.1','同一块礁石，改了航向，哪条记录还一样？'],
  ['j2','ferry','给出发和到岸消息配对','j2.0 j2.1','同一艘船过了两次河，怎么分清是哪一趟？'],
  ['j3','ferry','分清得分与学习','j3.0 j3.1','总分一样，下一次做决定时会有区别吗？'],
  ['j4','ferry','把未来的分数算回来','j4.0','站在渡口和桥头，同样的终点奖励各值多少？'],
  ['crossing','ferry','在桥上暂停','j4.1','试远路时，只记录到桥头，后半程的分数该从哪里接着算？'],
  ['j5','lake','缺一份分数怎么办','j5.0 j5.1','有一份没判，其他人的比较基准会怎样变化？'],
  ['j6','peak','核对评估的分母','j6.0 j6.1','先分清哪些结果还不知道，再判断模型有没有进步。'],
  ['s1','bamboo','跟踪一次工具调用','mask token','哪几段文字由模型自己写出？返回值属于哪次调用？'],
  ['s2','lake','检查判卷和组批','advantage mean','平均分一样，学到的方向就一样吗？'],
  ['s3','mill','看清队列和吞吐','batch rollout','多生成的答卷有多少真正用上了？'],
  ['s4','peak','定位最慢的一段','throughput','算一次真正能用的产量，再决定加卡的位置。'],
  ['s5','gate','查明请求用了哪一版','async staleness','计划、就绪和实际执行是三个时刻。哪一个能证明版本？'],
  ['s6','tower','恢复中断的任务','checkpoint','哪些结果能复用，哪些动作重复做会出错？'],
  ['memory','kiln','算清单卡预算','vram oom','能生成答案的卡，为什么训练时可能放不下？'],
  ['hardware','kiln','判断计算和带宽限制','gpu precision','做更多运算和搬更多数据，哪一个先碰到上限？'],
  ['parallel','kiln','把模型分到多张卡','parameter optimizer','分片之后，哪笔显存开销还在每张卡上？'],
  ['inference','kiln','给推理缓存分页','kv inference','多存一个词元，实际要多留多少空位？'],
  ['s2','lake','从奖励到策略','grpo ppo','同组比较能告诉我们什么？概率变化为什么需要约束？'],
  ['s2','bamboo','用已知答案验证评分器','verifier verl','答案算对了，程序一定能判对吗？'],
  ['s6','bamboo','沙箱之外还留下了什么','sandbox uni','工作区重建后，还需要查哪些外部记录？'],
  ['j1','ferry','从环境到行动','agent env observation action','试着把观察、行动、环境变化按发生时间排好。'],
  ['j2','ferry','读懂采样记录','trajectory','收到一批记录，怎样判断哪几趟已经结束？'],
  ['crossing','ferry','从试错到选路','rl policy','把探索关掉，再看程序自己会选哪条路。'],
  ['j4','ferry','折扣与回报','return discount','哪一步的收益会受折扣影响？'],
  ['j5','lake','零分与缺失','reward','没有收到判分，能直接给零分吗？'],
  ['s3','mill','从交卷到更新','training','答卷送到了，模型就已经用过了吗？'],
  ['memory','kiln','训练的额外开销','gradient activation','批次变大时，模型参数和中间结果各怎么变？'],
].map(([lab,realm,title,ids,prompt])=>({lab,realm,title,ids:ids.split(' '),prompt}));

const track=new Map(strands.flatMap(unit=>unit.ids.map(id=>[id,unit])));
const isKnow=t=>t.group==='terms'||t.group==='quizzes'||t.group==='modules'||t.group==='project'||t.group==='engineer'||t.group==='challenge'||t.group==='orders'||t.group==='letters'||t.group==='drills'||t.group==='recaps'||t.group==='handoffs';
// A map answer can set today's theme or come up for review. Keep new
// material on the original path when the learner hasn't chosen the map.
const unitOf=t=>['modules','project','engineer','challenge','orders','letters','drills','recaps','handoffs'].includes(t.group)?
  {lab:t.lab,realm:t.topic,title:t.title,prompt:t.hint}:track.get(t.id);
const isBattle=t=>t.group==='battles'||t.group==='trials';
const keyOf=t=>t.group+'.'+t.id;

export function dailyPlan({data,world,today,day,due,exams,byKey,weak}){
  const {quizzes,terms,battles,labs}=data.byGroup;
  const keys=new Map([...quizzes,...terms].map(t=>[t.id,t]));
  const sequence=[...track.keys()].map(id=>keys.get(id));
  const valid=t=>!t.locked;
  const newTask=sequence.find(t=>valid(t)&&!t.cleared&&!t.record?.correct);
  const reviews=due.filter(isKnow);
  const earned=today.priorKnowledgeDays;
  // Never let the oldest review occupy every future knowledge slot.
  // With a backlog, alternate new work and recall. Keep every original due date.
  const recap=reviews.length>3?earned%2===1:earned%3===2;
  const pending=exams.find(t=>!t.passed);
  const finishedBattle=byKey.get(today.battle);
  const target=finishedBattle?.topic||pending?.id;
  const inRealm=t=>unitOf(t).realm===target;
  // Only the knowledge card determines the lesson. A lab, battle or visit
  // cannot move it. A learner who deliberately answers elsewhere can branch.
  const know=byKey.get(today.know)||weak.find(isKnow)||
    (recap&&reviews[0])||newTask||
    (target&&(reviews.find(inRealm)||sequence.find(inRealm)))||
    reviews[0]||sequence[day%sequence.length];
  const strand=unitOf(know);
  const {realm}=strand;
  const matches=t=>isBattle(t)&&t.topic===realm;
  // A ferry exam includes discounting and value updates. Keep it open in
  // the world, but avoid sending a first-time reader there before the bridge.
  const basics=quizzes.filter(t=>/^j[1-4]/.test(t.id));
  const early=realm==='ferry'&&(know.id==='j4.1'||basics.some(t=>!t.done));
  const deferFerry=basics.some(t=>t.done)&&basics.some(t=>!t.done);
  const exam=!early&&exams.find(t=>t.id===realm&&t.ready&&!t.passed);
  const nextMove=battles.find(t=>matches(t)&&valid(t)&&!t.cleared);
  const moves=battles.filter(t=>matches(t)&&valid(t));
  const retry=weak.find(matches);
  const familiar=early&&moves[Math.min(moves.length-1,({j1:0,j2:1,j3:2}[strand.lab]??2))];
  const fight=finishedBattle||retry||familiar||exam||nextMove||due.find(matches)||moves[day%moves.length];
  const lab=byKey.get(today.lab)||weak.find(t=>t.group==='voyages')||due.find(t=>t.group==='voyages')||labs.find(t=>t.id===strand.lab);
  const goals=[
    ['know','知','答对一题',know.group==='handoffs'?'交付评审':know.group==='recaps'?'带练复盘':know.group==='drills'?'师父随堂练':know.group==='letters'?'师徒回信':know.group==='orders'?'委托验收':know.group==='challenge'?'工单验收':know.group==='engineer'?'工程验收':know.group==='project'?'项目验收':know.group==='terms'?'术语小测':know.group==='modules'?'知识自测':'课程题',know],
    ['lab','行','完成实验',lab.done?'再做一次':'动手验证',lab],
    ['battle','战',fight.group==='trials'?'突破考核':'挑战灵兽',fight.group==='trials'?'三问全对':'破一招',fight],
  ].map(([key,stamp,title,rule,task])=>({
    key,stamp,title,rule,task,done:!!today[key],
    review:due.some(t=>keyOf(t)===keyOf(task)),
  }));
  const chapter=labs.find(t=>t.id===strand.lab).path.split('#')[0];
  const reading=['modules','project','engineer','challenge','orders','letters','drills','recaps','handoffs'].includes(know.group)?know.guide:['verl','uni'].includes(know.id)?know.path.split('#')[0]:
    ['ppo','grpo'].includes(know.id)?'/docs/advanced/objectives/':chapter;
  return {goals,strand,reading,newTask,deferFerry};
}
