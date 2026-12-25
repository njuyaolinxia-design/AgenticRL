import {activities} from './volume/route.js';
import {commissions} from './growth/route.js';
import {tickets} from './challenge/route.js';
import {stations} from './engineer/route.js';
import {stages as projectStages,handoffTask} from './verlProject/route.js';
import {glossary} from './glossary.js';
import {lessons} from './lessons.js';
import {labCatalog} from './labCatalog.js';
import {regions} from './world/regions.js';
import {syllabus} from './curriculum.js';

// Use the local calendar date, not the length of a local day (23–25 hours).
const dayMs=86400000;
export function localDay(date=new Date()){
  return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/dayMs;
}
export function dateLabel(day){
  const date=new Date(day*dayMs);
  return (date.getUTCMonth()+1)+'月'+date.getUTCDate()+'日';
}
export const intervals=Object.freeze([1,3,7,14,30]);

// Only current, playable activities can earn a daily mark.
const slots=new Map();
const reviewable=new Set();
function register(group,id,slot){
  const key=group+'.'+id;
  slots.set(key,slot);
  if(group!=='labs'&&group!=='trials')reviewable.add(key);
}
for(const {id} of activities)register('voyages',id,'lab');
for(const id of Object.keys(glossary))register('terms',id,'know');
for(const lesson of lessons){
  lesson.questions.forEach((_,i)=>register('quizzes','j'+lesson.id+'.'+i,'know'));
}
for(const id of ['verl','uni'])register('quizzes',id,'know');
for(const order of commissions)register('orders',order.id,'know');
for(const t of tickets)register('challenge',t.id,'know');
for(const station of stations)register('engineer',station.id,'know');
register('handoffs',handoffTask.id,'know');
for(const stage of projectStages)register('project',stage.id,'know');
for(const unit of syllabus)for(const n of unit.modules)register('modules','m'+n,'know');
export const validModuleId=id=>typeof id==='string'&&slots.has('modules.'+id);
for(const lab of labCatalog){
  register('labs',lab.id,'lab');
  register('recaps',lab.id,'know');
}
for(const region of regions){
  register('letters',region.id,'know');
  for(let level=1;level<=3;level++)register('drills',region.id+'.'+level,'know');
  region.moves.forEach((_,i)=>register('battles',region.id+'.'+i,'battle'));
  register('trials',region.id,'battle');
  // Only failed exam items join the queue. They never count as a battle by themselves.
  for(let i=0;i<5;i++)reviewable.add('trials.'+region.id+'.'+i);
}
const validDay=value=>Number.isInteger(value)&&Math.abs(value)<1000000;
const count=row=>new Set(row.items.map(key=>slots.get(key))).size;
const hasKnowledge=row=>row.items.some(key=>slots.get(key)==='know');

// Keep at most seven active dates. Older full dates need only a running
// total and the length/end of their last streak. A new attempt cannot erase
// today's earlier success, including when a different section is reset.
export function readClock(value){
  const reviews={};
  for(const key of reviewable){
    const r=value?.reviews?.[key];
    if(!validDay(r?.due)||!Number.isInteger(r.stage)||r.stage<0||r.stage>=intervals.length)continue;
    if(r.retry!==undefined&&typeof r.retry!=='boolean')continue;
    reviews[key]=r.retry?{due:r.due,stage:0,retry:true}:{due:r.due,stage:r.stage};
  }
  const days=[];
  if(Array.isArray(value?.days)){
    for(const row of value.days.slice(-7)){
      if(!validDay(row?.day)||!Array.isArray(row.items)||days.some(d=>d.day===row.day))continue;
      const items=[...new Set(row.items.slice(0,slots.size).filter(key=>slots.has(key)))];
      if(items.length)days.push({day:row.day,items});
    }
    days.sort((a,b)=>a.day-b.day);
  }
  const a=value?.archive;
  const valid=validDay(a?.end)&&(!days.length||a.end<days[0].day)&&
    Number.isInteger(a.total)&&a.total>0&&a.total<=1000000&&
    Number.isInteger(a.streak)&&a.streak>=1&&a.streak<=a.total;
  // Count knowledge days separately. A learner who skips battles still
  // alternates new lessons and recall, without receiving a daily stamp.
  const archivedKnowledge=Number.isInteger(value?.archivedKnowledge)&&value.archivedKnowledge>=0&&
    value.archivedKnowledge<=1000000?value.archivedKnowledge:0;
  return {reviews,days,archive:valid?{end:a.end,total:a.total,streak:a.streak}:null,
    archivedKnowledge:Math.max(archivedKnowledge,valid?a.total:0)};
}

function advance(previous,row){
  if(count(row)<3)return previous;
  return {end:row.day,total:(previous?.total||0)+1,
    streak:previous?.end===row.day-1?previous.streak+1:1};
}

export function logStudy(clock,group,id,ok,day=localDay()){
  const state=readClock(clock);
  if(!validDay(day)||typeof ok!=='boolean'||typeof id!=='string'||typeof group!=='string')return state;
  const key=group+'.'+id;
  if(!slots.has(key)&&!reviewable.has(key))return state;
  if(reviewable.has(key)){
    const last=state.reviews[key];
    if(group==='trials'&&ok&&!last)return state;
    if(!ok)state.reviews[key]={due:day,stage:0,retry:true};
    else if(!last||last.retry||day>=last.due){
      const stage=!last||last.retry?0:Math.min(last.stage+1,intervals.length-1);
      state.reviews[key]={due:day+intervals[stage],stage};
    }
  }
  if(!slots.has(key)||!ok||(state.archive&&day<=state.archive.end))return state;
  const row=state.days.find(d=>d.day===day);
  if(row){
    if(!row.items.includes(key))row.items.push(key);
  }else{
    state.days.push({day,items:[key]});
    state.days.sort((a,b)=>a.day-b.day);
    if(state.days.length>7){
      const oldest=state.days.shift();
      state.archivedKnowledge+=Number(hasKnowledge(oldest));
      state.archive=advance(state.archive,oldest);
    }
  }
  return state;
}

export function dailyStatus(clock,day=localDay()){
  const {days,archive,archivedKnowledge}=readClock(clock);
  const priorKnowledgeDays=archivedKnowledge+days.filter(row=>row.day<day&&hasKnowledge(row)).length;
  const slotsToday={know:'',lab:'',battle:''};
  const week=Array.from({length:7},(_,i)=>({day:day-6+i,count:0}));
  let tally=archive&&archive.end<=day?archive:null;
  for(const row of days){
    if(row.day>day)break;
    tally=advance(tally,row);
    if(row.day>=day-6)week[row.day-day+6].count=count(row);
    if(row.day===day)for(const key of row.items)slotsToday[slots.get(key)]||=key;
  }
  return {...slotsToday,count:week[6].count,week,priorKnowledgeDays,total:tally?.total||0,
    streak:tally&&tally.end>=day-1?tally.streak:0};
}

export function resetClock(clock,scope,day=localDay()){
  if(scope==='journal')return readClock();
  const state=readClock(clock);
  if(scope!=='journey'&&scope!=='world')return state;
  const matches=key=>scope==='journey'?/^(quizzes|labs|recaps)\.j[1-6](\.|$)/.test(key):slots.get(key)==='battle'||key.startsWith('trials.');
  for(const key of Object.keys(state.reviews))if(matches(key))delete state.reviews[key];
  const today=state.days.find(row=>row.day===day);
  if(today){
    today.items=today.items.filter(key=>!matches(key));
    if(!today.items.length)state.days=state.days.filter(row=>row!==today);
  }
  return state;
}

export function reviewDate(entry,day){
  if(entry.retry)return '答错待复练';
  const days=entry.due-day;
  return days<0?'已到期 '+(-days)+' 天':days===0?'今天复习':days===1?'明天复习':dateLabel(entry.due)+'复习';
}
