import {dailyStatus,reviewDate} from './studyClock.js';
import {route,byId,nextRank,trialPath} from './world/regions.js';
import {trialBank,calculationIndex} from './trialCases.js';
import {dailyPlan} from './studyPath.js';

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
    if(ready)trialBank(id,saved.trials[id+'.'+calculationIndex]?.variant).forEach((q,i)=>{
      const question=id+'.'+i;
      const record=saved.trials[question];
      if(!record||record.attempts===record.correct)return;
      const item={...exam,id:question,title:region.place+(i===calculationIndex?' · 换数手算':' · 突破错题'),prompt:q.prompt,record,
        label:record.last?'已订正':'待复练',
        hint:q.reason,guide:q.guide,wrong:!record.last,fixed:record.last,
        path:path+'&focus='+i,action:i===calculationIndex?'换数再算':'从这题重考'};
      (record.last?corrected:errors).push(item);
    });
    return exam;
  });
  return {exams,errors,corrected};
}

export function cultivation(data,saved,world,day){
  const today=dailyStatus(saved.clock,day);
  const byKey=new Map([...data.all,...data.byGroup.voyages,...data.byGroup.modules,...data.byGroup.project,...data.byGroup.engineer,...data.byGroup.challenge,...data.byGroup.orders,...data.byGroup.letters,...data.byGroup.drills,...data.byGroup.recaps,...data.byGroup.handoffs].map(t=>[keyOf(t),t]));
  const {exams,errors,corrected}=trialsFor(saved,world,data);
  const goal=nextRank(world.passed.length,world.floor);
  for(const exam of [...exams,...errors,...corrected])byKey.set(keyOf(exam),exam);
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
  const daily=dailyPlan({data,world,today,day,due,exams,byKey,weak});
  const {goals,strand,newTask}=daily;
  const [know,lab,battle]=goals;
  const open=exams.filter(t=>t.ready&&!t.passed&&(!daily.deferFerry||t.id!=='ferry'||t.attempts));
  const nextExam=open.find(t=>t.id===strand.realm)||open.find(t=>t.attempts)||open[0];
  let next=data.next;
  if(weak.length){
    const t=weak[0];
    next={...t,action:t.group==='trials'?t.action:'再练一次',
      reason:'这'+({terms:'个词',quizzes:'道题',modules:'道自测题',project:'项实战',engineer:'站',challenge:'份工单',orders:'份委托',letters:'封回信',drills:'道随堂题',recaps:'道复盘题',voyages:'次实验',handoffs:'份交付单',battles:'一招',trials:'道考题'}[t.group])+
        '答错过 '+(t.record.attempts-t.record.correct)+' 次。'+(t.prompt||t.hint)};
  }else if(saved.latest?.group==='voyages'&&!due.length){
    next=data.next;
  }else if(['继续师徒剧情','回到本章'].includes(data.next.action)&&!due.length){
    next=data.next;
  }else if(saved.latest?.group==='orders'&&data.byGroup.orders.some(t=>!t.done&&!t.locked)&&!due.length){
    next=data.next;
  }else if(saved.latest?.group==='challenge'&&data.byGroup.challenge.some(t=>!t.done)&&!due.length){
    const task=data.byGroup.challenge.find(t=>!t.done);
    next={...task,reason:task.question,action:'接下一份工单'};
  }else if(saved.latest?.group==='engineer'&&data.byGroup.engineer.some(t=>!t.done)&&!due.length){
    const station=data.byGroup.engineer.find(t=>!t.done);
    next={...station,reason:station.bridge,action:'继续工程师路线'};
  }else if(nextExam&&(nextExam.id===strand.realm||today.battle||today.count===0)){
    next={...nextExam,reason:'你已获得'+nextExam.region.reward+'。两道情境选择，一道换数手算，全对可得'+nextExam.region.place+'道印。'};
  }else if(today.count<3){
    const slot=!lab.done&&!lab.task.done?lab:!know.done?know:!lab.done?lab:battle;
    const task=slot.task;
    const first=!today.count&&task.id==='j1'&&data.next.action==='进入第一关';
    if(!first)next={...task,spaced:slot.review,reason:strand.prompt+' '+(slot.review?'今天到期，试着独立完成。':slot.key==='lab'?task.hint:''),
      action:slot.review?'开始复习':slot.key==='lab'?'做实验':slot.key==='battle'?(task.action||'去过招'):task.group==='terms'?'测一词':'去答题'};
  }else if(due.length){
    next={...due[0],action:'开始复习',spaced:true,reason:'三课已完成。还有到期的练习，先不看提示，试着独立做一次。'};
  }else if(saved.latest?.group==='project'&&data.byGroup.project.some(t=>!t.done)){
    const step=data.byGroup.project.find(t=>!t.done);
    next={...step,reason:step.hint,action:'继续 verl 实战'};
  }else if(newTask){
    next={...newTask,reason:'三课已完成。还有余力，可以接着学下一项。',action:newTask.group==='terms'?'测一词':'去答题'};
  }
  return {today,...daily,exams,goal,weak,fixed,schedule,due,upcoming,next,day};
}
