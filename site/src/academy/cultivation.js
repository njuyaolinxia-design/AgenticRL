import {dailyStatus,reviewDate} from './studyClock.js';
import {route,byId,nextRank,trialPath} from './world/regions.js';
import {trialQuestions} from './trialQuestions.js';

const keyOf=t=>t.group+'.'+t.id;
const openMove=(data,id)=>data.byGroup.battles.find(t=>t.topic===id&&!t.cleared&&!t.locked);
// Each exam is a separate, three-question attempt. Its mistakes link back to
// the exact case without changing course accuracy or awarding practice stars.
function trialsFor(saved,world,data){
  const errors=[],corrected=[];
  const exams=route.map(id=>{
    const region=byId(id);
    const ready=world.scores[id]===region.moves.length;
    const {attempts,best}=world.trials[id];
    const passed=best===3;
    const path=ready?trialPath(id):openMove(data,id).path;
    const exam={group:'trials',id,topic:id,region,ready,attempts,best,passed,path,
      title:region.place+' · 突破考核',action:passed?'再考一次':'参加考核'};
    if(ready)trialQuestions[id].forEach((q,i)=>{
      const question=id+'.'+i;
      const record=saved.trials[question];
      if(!record||record.attempts===record.correct)return;
      const item={...exam,id:question,title:region.place+' · 突破错题',prompt:q.prompt,record,
        label:record.last?'已订正':'待复练',
        hint:q.reason,guide:q.guide,wrong:!record.last,fixed:record.last,
        path:path+'&focus='+i,action:'从这题重考'};
      (record.last?corrected:errors).push(item);
    });
    return exam;
  });
  return {exams,errors,corrected};
}

export function cultivation(data,saved,world,day){
  const today=dailyStatus(saved.clock,day);
  const byKey=new Map(data.all.map(t=>[keyOf(t),t]));
  const {exams,errors,corrected}=trialsFor(saved,world,data);
  const nextExam=exams.find(t=>t.ready&&!t.passed&&t.attempts)||exams.find(t=>t.ready&&!t.passed);
  const goal=nextRank(world.passed.length,world.floor);
  const schedule=[];
  for(const [key,r] of Object.entries(saved.clock.reviews)){
    const item=byKey.get(key);
    if(!item?.record||item.locked)continue;
    schedule.push({...item,review:r,reviewLabel:reviewDate(r,day)});
  }
  schedule.sort((a,b)=>Number(b.wrong)-Number(a.wrong)||a.review.due-b.review.due);
  const due=schedule.filter(t=>t.review.due<=day);
  const upcoming=schedule.filter(t=>t.review.due>day);
  const weak=data.weak.concat(errors).sort((a,b)=>
    (b.record.attempts-b.record.correct)-(a.record.attempts-a.record.correct));
  const fixed=data.fixed.concat(corrected);
  const next=weak.length?{
    ...weak[0],action:weak[0].group==='trials'?'从这题重考':'再练一次',
    reason:'这'+({terms:'个词',quizzes:'道题',battles:'一招',trials:'道考题'}[weak[0].group])+
      '答错过 '+(weak[0].record.attempts-weak[0].record.correct)+' 次。'+(weak[0].prompt||weak[0].hint),
  }:due.length?{
    ...due[0],action:'开始复习',spaced:true,
    reason:'上次已经答对，'+(due[0].review.due<day?'现在已过复习日。':'今天到了复习日。')+'先不看提示，试着独立做一次。',
  }:nextExam?{
    ...nextExam,reason:'你已获得'+nextExam.region.reward+'。用三个新情境检验所学，全对就能得到'+nextExam.region.place+'道印。',
  }:data.next;

  // Goals stay the same all day. Suggestions can adapt until a goal is met.
  // Then pin the first activity that actually completed it, across reloads.
  const knowledge=t=>t.group==='terms'||t.group==='quizzes';
  const battle=t=>t.group==='battles'||t.group==='trials';
  const focus=next.topic;
  const {terms,labs,quizzes,battles}=data.byGroup;
  const priorities=[...weak,...due,next];
  const remaining=items=>items.find(t=>t.topic===focus&&!t.done&&!t.locked);
  const know=priorities.find(knowledge)||remaining(quizzes)||remaining(terms)||
    terms.find(t=>!t.done)||terms[day%terms.length];
  const lab=next.group==='labs'?byKey.get(keyOf(next)):remaining(labs)||labs.find(t=>!t.done)||labs[day%labs.length];
  const fight=priorities.find(battle)||nextExam||openMove(data,focus)||openMove(data,world.at)||battles[day%battles.length];
  for(const exam of exams)byKey.set(keyOf(exam),exam);
  const goals=[
    ['know','知','答对一题','术语或课程题',know],
    ['lab','行','完成实验','完成一次动手目标',lab],
    ['battle','战','挑战灵兽','破一招或通过考核',fight],
  ].map(([key,stamp,title,rule,suggestion])=>{
    const done=!!today[key];
    const task=byKey.get(today[key])||suggestion;
    const review=due.some(t=>keyOf(t)===keyOf(task));
    return {key,stamp,title,rule,done,task,review};
  });
  return {today,goals,exams,goal,weak,fixed,schedule,due,upcoming,next,day};
}
