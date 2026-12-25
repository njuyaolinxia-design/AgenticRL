import {activities} from './volume/route.js';
import {labLink} from './coach/model.js';
import {courses as practices} from './tutor/catalog.js';
import {chapters,storyPlan} from './story/route.js';
import {orderPlan} from './growth/route.js';
import {tickets} from './challenge/route.js';
import {stations} from './engineer/route.js';
import {stages as projectStages,projectProgress,canDeliver,handoffTask} from './verlProject/route.js';
import {lessons} from './lessons.js';
import {glossary} from './glossary.js';
import {labCatalog} from './labCatalog.js';
import {regions,byId,route,clues} from './world/regions.js';
import {modules,stationOf,curriculum,dimensions} from './curriculum.js';
import {moduleQuiz} from './moduleQuiz.js';

// Give each task one primary topic, even when several lessons mention it.
// Progress inside a topic measures completed activities, not an exam grade.
const syllabus={
  ferry:['rl agent env observation action reward trajectory policy return discount','j1 j2 j3 j4 crossing'],
  mill:['rollout training batch','s3'],
  kiln:['gpu vram precision parameter gradient optimizer activation kv oom inference','memory hardware parallel inference'],
  gate:['async staleness','s5'],
  lake:['mean advantage grpo ppo','j5 s2'],
  bamboo:['token mask sandbox verifier','s1'],
  tower:['checkpoint','s6'],
  peak:['throughput','j6 s4'],
};
const questionSkills=[
  ['辨认动作','分清观察与奖励'],['找到同一趟缺的那一桨','找回缺失记录'],
  ['按误差更新估值','判断是否真的训练过'],['分清更新目标与更新量','判断截断后从哪里继续'],
  ['重算缺分后的均值','发现筛掉超时样本的偏差'],['选对覆盖率的分母','公平比较两版模型'],
];
const topics=column=>Object.fromEntries(Object.entries(syllabus).flatMap(([topic,items])=>
  items[column].split(' ').map(id=>[id,topic])));
const termTopics=topics(0),labTopics=topics(1);
const labById=Object.fromEntries(labCatalog.map(l=>[l.id,l]));
export const kinds={voyages:'小船实验',terms:'术语',labs:'实验',quizzes:'答题',battles:'招式',modules:'知识自测',project:'verl 实战',engineer:'工程师路线',challenge:'独立挑战',orders:'实战委托',letters:'师徒回信',drills:'师父随堂练',recaps:'带练复盘',handoffs:'独立交付'};
export const termPath=id=>'/glossary/?test='+id+'#'+id;
export const quizPath=(id,i)=>'/journey/'+id+'/?question='+(i+1)+'#quiz';
export const movePath=(id,i)=>'/world/?realm='+id+'&battle=1&move='+(i+1);
const guideLabs={ferry:'j1',mill:'s3',kiln:'inference',gate:'s5',lake:'j5',tower:'s6',peak:'j6'};
const mapChecks=modules.map(({id,title})=>{
  const unit=stationOf(id);
  return {id:'m'+id,topic:unit.id,lab:unit.lab,hint:moduleQuiz[id].prompt,
    title:String(id).padStart(2,'0')+' · '+title,path:'/map/#test'+id,guide:'/map/#m'+id};
});
const framework=[
  {id:'verl',topic:'bamboo',title:'verl · 严格判分',hint:'分开检查答案的格式和数值。',path:'/docs/frameworks/verl/intro/#try',guide:'/glossary/#verifier'},
  {id:'uni',topic:'peak',title:'Uni-Agent · 通过率',hint:'先确认参加测试的是谁，再解释通过率。',path:'/docs/frameworks/uni-agent/intro/#try',guide:labById.j6.path},
];

function tasks({levels},world){
  const terms=Object.values(glossary).map(t=>({
    id:t.id,topic:termTopics[t.id],title:t.label,hint:t.definition,path:termPath(t.id),guide:t.path,
  }));
  const labs=labCatalog.map(l=>({...l,topic:labTopics[l.id],hint:l.goal}));
  const quizzes=lessons.flatMap(l=>l.questions.map((_,i)=>({
    id:'j'+l.id+'.'+i,topic:labTopics['j'+l.id],title:l.scene+' · '+questionSkills[l.id-1][i],
    hint:l.takeaway,guide:labById['j'+l.id].path,path:quizPath(l.id,i),
    cleared:levels[l.id-1]>i,locked:i>levels[l.id-1],
  }))).concat(framework);
  const battles=regions.flatMap(r=>r.moves.map((move,i)=>({
    id:r.id+'.'+i,topic:r.id,title:r.place+' · '+move,hint:clues[r.id][i],path:movePath(r.id,i),
    guide:r.id==='bamboo'?'/docs/advanced/sandbox/':labById[guideLabs[r.id]].path,
    cleared:world.scores[r.id]>i,locked:i>world.scores[r.id],
  })));
  return {terms,labs,quizzes,battles};
}

function track(group,task,saved){
  const record=saved[group]?.[task.id];
  const recent=saved.latest?.group===group&&saved.latest.id===task.id;
  const lab=group==='labs';
  const wrong=!!record&&!lab&&!record.last;
  const fixed=!lab&&record?.last&&record.attempts>record.correct;
  const done=lab?!!record:record?record.last:!!task.cleared;
  const label=task.locked&&group==='orders'?'看解锁条件':wrong?'待复练':fixed?'已订正':lab?(done?'已完成':'待动手'):
    record?'已答对':task.cleared?'已通过 · 未测':task.locked?'待解锁':'待测';
  return {...task,group,record,recent,wrong,fixed:!!fixed,done,label};
}

const sum=(items,fn)=>items.reduce((count,item)=>count+Number(fn(item)),0);
export function accuracy(items){
  const scored=items.map(i=>i.record).filter(Boolean);
  const first=sum(scored,r=>r.first),attempts=sum(scored,r=>r.attempts),correct=sum(scored,r=>r.correct);
  return {first,seen:scored.length,attempts,correct,rate:scored.length?Math.round(100*first/scored.length):null};
}

export function journal(saved,course,world){
  const groups=Object.entries(tasks(course,world)).map(([group,rows])=>[group,rows.map(t=>track(group,t,saved))]);
  const all=groups.flatMap(([,rows])=>rows);
  const byGroup=Object.fromEntries(groups);
  // Map mastery has its own denominator. It shares the correction queue
  // without changing the original course score or the 92 activity totals.
  byGroup.modules=mapChecks.map(t=>track('modules',t,saved));
  byGroup.project=projectStages.map(t=>track('project',{...t,title:'verl · '+t.title,
    hint:saved.practicum?.[t.id]?.issue||t.hint,advice:saved.practicum?.[t.id]},saved));
  byGroup.handoffs=canDeliver(saved)?[track('handoffs',{...handoffTask,
    hint:saved.handoffs?.verl?.message||handoffTask.hint},saved)]:[];
  byGroup.engineer=stations.map(t=>track('engineer',{...t,title:t.label+' · '+t.title,
    hint:saved.engineer?.[t.id]?.message||t.hint},saved));
  byGroup.challenge=tickets.map(t=>track('challenge',{...t,hint:saved.challenge?.[t.id]?.message||t.hint},saved));
  byGroup.orders=orderPlan(saved,world).rows.map(t=>track('orders',{...t,hint:t.record?.message||t.hint},saved));
  byGroup.letters=chapters.map(t=>track('letters',{...t,hint:saved.letters?.[t.id]?.message||t.hint},saved));
  byGroup.drills=practices.map(t=>track('drills',{...t,hint:saved.drills?.[t.id]?.message||t.hint},saved));
  byGroup.recaps=byGroup.labs.filter(t=>t.done).map(t=>track('recaps',{
    id:t.id,topic:t.topic,lab:t.id,title:t.title+' · 复盘',guide:labLink(t.id),path:labLink(t.id,'review'),
    hint:saved.recaps?.[t.id]?.message||t.goal,
  },saved));
  byGroup.voyages=activities.map(t=>track('voyages',{...t,title:'小船 · '+t.title,
    hint:saved.voyages?.[t.id]?.message||t.hint},saved));
  const scored=all.concat(byGroup.voyages,byGroup.modules,byGroup.project,byGroup.engineer,byGroup.challenge,byGroup.orders,byGroup.letters,byGroup.drills,byGroup.recaps,byGroup.handoffs);
  const weak=scored.filter(t=>t.wrong&&!t.locked).sort((a,b)=>
    (b.record.attempts-b.record.correct)-(a.record.attempts-a.record.correct)||Number(b.recent)-Number(a.recent));
  const fixed=scored.filter(t=>t.fixed);
  const areas=regions.map(region=>{
    const items=all.filter(t=>t.topic===region.id);
    return {region,items,done:sum(items,t=>t.done),missed:sum(items,t=>t.wrong)};
  });
  const quiz=accuracy(byGroup.quizzes);
  const completed=Object.fromEntries(groups.map(([key,items])=>[key,sum(items,t=>t.done)]));
  const next=recommend({all:scored,weak,byGroup,course,world,saved});
  return {byGroup,all,areas,weak,fixed,completed,quiz,next};
}

const actions={terms:'测一词',labs:'做实验',quizzes:'去答题',battles:'去过招'};
function recommend({all,weak,byGroup,course,world,saved}){
  const pick=(task,reason,action=actions[task.group])=>({...task,reason,action});
  if(weak.length){
    const task=weak[0];
    const misses=task.record.attempts-task.record.correct;
    return pick(task,'这'+({terms:'个词',quizzes:'道题',modules:'道自测题',project:'项实战',engineer:'站',challenge:'份工单',orders:'份委托',letters:'封回信',drills:'道随堂题',recaps:'道复盘题',voyages:'次实验',handoffs:'份交付单',battles:'一招'}[task.group])+'答错过 '+misses+' 次。'+task.hint,'再练一次');
  }
  const {labs,quizzes,terms,battles}=byGroup;
  const latest=all.find(i=>i.recent);
  const lab=id=>labs.find(t=>t.id===id&&!t.done);
  const question=id=>quizzes.find(t=>t.id.startsWith(id+'.')&&!t.done&&!t.locked);
  const move=id=>battles.find(t=>t.topic===id&&!t.done&&!t.locked);
  const word=topic=>terms.find(t=>t.topic===topic&&!t.done);
  if(latest){
    const {group,topic,id}=latest;
    const region=byId(topic);
    if(group==='voyages'){
      const task=byGroup.voyages.find(t=>!t.done);
      if(task)return pick(task,task.hint,'继续小船实验');
      if(saved.evidence?.boatcode)return {...latest,title:'把小船换成代码助手',path:'/volume/#handoff',
        reason:'已核对八站实验与补代码报告。独立组装一批训练后，用同一思路追踪 verl 的请求。',action:'接手真实框架'};
      if(saved.evidence?.boatcpu)return {...latest,title:'自己写三条规则',path:'/volume/#workshop',
        reason:'示例已经跑通。打开 practice.py，补齐评分、版本检查和更新贡献。',action:'继续补代码'};
      return {...latest,title:'用 Python 复现小船训练',path:'/volume/#workshop',
        reason:'八境实验和独立验收已通过。用同一份试航表检验电脑上的训练结果。',action:'打开项目包'};
    }
    if(group==='drills'||group==='recaps'){
      const row=storyPlan(saved,world).rows.find(c=>c.id===topic);
      if(row.next)return {...latest,path:row.chapter,title:region.place+' · '+row.next.title,
        reason:(group==='recaps'?'复盘':'随堂练')+'已经答对。'+row.next.detail,action:'回到本章'};
    }
    if(group==='letters'){
      const plan=storyPlan(saved,world);
      const row=plan.rows.find(t=>t.id===id);
      const chapter=row.next?row:plan.next;
      if(chapter)return {...latest,path:chapter.chapter,title:chapter.region.place+' · '+chapter.next.title,
        reason:chapter.next.detail,action:'继续师徒剧情'};
    }
    if(group==='orders'){
      const next=byGroup.orders.find(t=>!t.done&&!t.locked);
      if(next)return pick(next,next.hint,'继续实战委托');
    }
    if(group==='challenge'){
      const next=byGroup.challenge.find(t=>!t.done);
      if(next)return pick(next,next.question,'接下一份工单');
    }
    if(group==='engineer'){
      const next=byGroup.engineer.find(t=>!t.done);
      if(next)return pick(next,next.bridge,'继续工程师路线');
    }
    if(group==='battles'){
      const next=move(topic);
      if(next)return pick(next,'刚刚破了「'+latest.title.split(' · ')[1]+'」。再试一招，看看能否独立判断。','继续挑战');
    }
    if(group==='labs'&&question(id))return pick(question(id),'刚做完「'+latest.title+'」，换一道题检验刚才的观察。');
    if(group==='modules'&&lab(latest.lab))return pick(lab(latest.lab),'刚答对「'+latest.title+'」，试试'+region.place+'的配套实验。'+lab(latest.lab).hint);
    if(group==='quizzes'){
      const lesson=id.split('.')[0];
      if(question(lesson))return pick(question(lesson),'上一题已答对，再答一题就能点亮这关的灯。');
      if(lab(lesson))return pick(lab(lesson),'答题已经通过，再亲手验证一次。'+lab(lesson).hint);
    }
    if(group==='terms'){
      const connected=labs.find(t=>t.path===latest.guide+'#lab'&&!t.done) || labs.find(t=>t.topic===topic&&!t.done);
      if(connected)return pick(connected,'刚答对「'+latest.title+'」，动手看看它怎样影响结果。'+connected.hint);
    }
    if(group!=='battles'&&move(topic))return pick(move(topic),'到'+region.place+'和'+region.spirit+'过招，把刚学的知识用在新情境里。');
    if(group!=='terms'&&word(topic))return pick(word(topic),'刚练过「'+region.skill+'」，用一道情境题检查相关概念。');
  }
  if(course.next){
    const n=course.next,id='j'+n;
    if(course.levels[n-1]===1&&question(id))return pick(question(id),'第一题已通过，接着点亮'+lessons[n-1].scene+'的灯。');
    if(lab(id))return pick({...lab(id),path:'/journey/'+n+'/',title:lessons[n-1].scene+' · '+lessons[n-1].title},
      (n===1?'先划一桨，看看小船收到了什么反馈。':'从还没点亮的第'+'〇一二三四五六'[n]+'关开始。')+lab(id).hint,'进入第'+'〇一二三四五六'[n]+'关');
    if(question(id))return pick(question(id),'实验已经做完，用一道题检验刚才的观察。');
  }
  const active=world.next&&world.scores[world.at]>0&&move(world.at);
  if(active)return pick(active,'这场挑战还没结束，接着上次的进度破盾。');
  const nextLab=labs.find(t=>!t.done);
  if(nextLab)return pick(nextLab,'补一个还没做完的实验。'+nextLab.hint);
  const remaining=route.map(move).find(Boolean);
  if(remaining)return pick(remaining,'到八境里换个场景，试试能否独立解决问题。');
  const pending=quizzes.concat(terms).find(t=>!t.done&&!t.locked);
  if(pending)return pick(pending,'这里还没有作答记录。用一道小测查漏补缺。');
  const area=curriculum(saved,course,world).recommended;
  if(area)return {topic:area.id,title:area.next.title,path:area.next.path,action:'继续'+dimensions[area.next.kind],
    reason:'基础练习已经完成。接着完成'+area.place+'的学习清单。'+area.goal};
  const project=projectProgress(saved);
  if(project.next)return {...project.next,reason:'主线已经完成。'+project.next.hint,action:'继续 verl 实战'};
  const nextStation=byGroup.engineer.find(t=>!t.done);
  if(nextStation)return pick(nextStation,nextStation.bridge,'进入工程师路线');
  const ticket=byGroup.challenge.find(t=>!t.done);
  if(ticket)return pick(ticket,ticket.question,'接手独立挑战');
  const order=byGroup.orders.find(t=>!t.done&&!t.locked);
  if(order)return pick(order,order.hint,'接取实战委托');
  return {topic:'peak',title:'用 verl 跑一次完整实验',path:'/docs/advanced/capstone/',reason:'手记中的练习都已完成。带着自己的记录，尝试独立复现一次训练。',action:'进入综合实验'};
}
