import {isBoat} from './volume/route.js';
import {isLab,helpLevel} from './coach/model.js';
import {courseById} from './tutor/catalog.js';
import {chapterById} from './story/route.js';
import {orderById} from './growth/route.js';
import {tickets,ticketById,draftName} from './challenge/route.js';
import {stationById,draftKey} from './engineer/route.js';
import {stages as projectStages,canDeliver,handoffTask} from './verlProject/route.js';
import {missions} from './missions.js';
import {logStudy,readClock,resetClock,validModuleId} from './studyClock.js';
// Each scored activity has one bounded record. Never infer answers from a
// page visit, a lantern or a replayable world star. The engineering route also keeps bounded feedback and the last successful result.
export const learningKey='arl.learning.v1';
const evidenceIds=['python','math','memory','receipts','paircpu','boatcpu','boatcode',...missions.map(m=>m.id)];
const groups=new Map([['term','terms'],['quiz','quizzes'],['battle','battles'],['trial','trials'],['module','modules'],['stage','project'],['station','engineer'],['case','challenge'],['order','orders'],['letter','letters'],['drill','drills'],['recap','recaps'],['handoff','handoffs'],['boat','voyages']]);
const validId=id=>typeof id==='string'&&/^[a-z][a-z0-9]{0,24}(?:\.[0-9])?$/.test(id)&&!Object.hasOwn(Object.prototype,id);
const validAttempt=(group,id)=>group==='voyages'?isBoat(id):group==='handoffs'?id===handoffTask.id:group==='recaps'?isLab(id):group==='drills'?!!courseById(id):group==='letters'?!!chapterById(id):group==='orders'?!!orderById(id):group==='challenge'?!!ticketById(id):group==='engineer'?!!stationById(id):group==='project'?projectStages.some(s=>s.id===id):group==='modules'?validModuleId(id):validId(id);
const listeners=new Set();
let memory='', temporary=false;
export const serverLearning=()=>'';
export const learningTemporary=()=>temporary;
export function readLearning(){
  if(!temporary){
    try{memory=window.localStorage.getItem(learningKey)||'';}
    catch{temporary=true;}
  }
  return memory;
}

function notify(){listeners.forEach(fn=>fn());}
function sync(event){if(event.key===null||event.key===learningKey)notify();}
export function subscribeLearning(fn){
  if(!listeners.size)window.addEventListener('storage',sync);
  listeners.add(fn);
  return ()=>{
    listeners.delete(fn);
    if(!listeners.size)window.removeEventListener('storage',sync);
  };
}

// Store only a short label from the evaluator. Never persist imported logs.
const note=value=>typeof value==='string'?value.replace(/[\u0000-\u001f<>\u2028\u2029]/g,' ').trim().slice(0,160):'';
export function parseLearning(raw){
  const state={terms:{},quizzes:{},battles:{},trials:{},modules:{},project:{},engineer:{},challenge:{},orders:{},letters:{},drills:{},recaps:{},coaching:{},practicum:{},handoffs:{},voyages:{},labs:{},evidence:{},latest:null,clock:readClock()};
  let value;
  try{value=raw&&JSON.parse(raw);}catch{return state;}
  if(!value||typeof value!=='object')return state;
  for(const group of groups.values()){
    for(const [id,item] of Object.entries(value[group]||{})){
      if(!validAttempt(group,id)||!item||(group==='recaps'&&value.labs?.[id]!==true))continue;
      if(group==='handoffs'&&!canDeliver(state))continue;
      const {attempts,correct,first,last}=item;
      if(!Number.isSafeInteger(attempts)||attempts<1||!Number.isSafeInteger(correct)||
        typeof first!=='boolean'||typeof last!=='boolean'||(attempts===1&&first!==last))continue;
      const hits=Number(first)+(attempts>1?Number(last):0);
      if(correct<hits||correct>hits+Math.max(0,attempts-2))continue;
      const record={attempts,correct,first,last};
      if(!last&&hasChoice(group,item.choice))record.choice=item.choice;
      if(group==='handoffs'&&last&&['brief','room'].includes(item.patch))record.patch=item.patch;
      if(group==='drills'&&validVariant(item.seed))record.seed=item.seed;
      if(group==='voyages'||group==='handoffs'||group==='recaps'||group==='drills'||group==='engineer'||group==='challenge'||group==='orders'||group==='letters'){
        if(group==='letters'&&validVariant(item.variant)&&item.variant<3)record.variant=item.variant;
        if(group==='challenge'){
          record.solo=correct>0&&item.solo===true;
          record.hints=Number.isInteger(item.hints)&&item.hints>=0&&item.hints<=3?item.hints:0;
        }
        if(correct&&note(item.proof))record.proof=note(item.proof);
        if(!last&&note(item.message))record.message=note(item.message);
      }
      if(group==='trials'&&id.endsWith('.4')&&validVariant(item.variant))record.variant=item.variant;
      state[group][id]=record;
    }
  }
  for(const [id,done] of Object.entries(value.labs||{}))if(validId(id)&&done===true)state.labs[id]=true;
  for(const [id,row] of Object.entries(value.coaching||{})){
    if(isLab(id)&&state.labs[id]&&helpLevel(row?.hint))state.coaching[id]={hint:row.hint};
  }
  for(const {id} of projectStages){
    const entry=value.practicum?.[id],record=state.project[id];
    if(!record||!helpLevel(entry?.hint))continue;
    state.practicum[id]={hint:entry.hint,solo:!!record.correct&&entry.solo===true,
      issue:record.last?'':note(entry.issue)};
  }
  for(const id of evidenceIds)if(value.evidence?.[id]===true)state.evidence[id]=true;
  state.clock=readClock(value.clock);
  const {group,id}=value.latest||{};
  if((group==='labs'||[...groups.values()].includes(group))&&validId(id)&&state[group]?.[id])state.latest={group,id};
  return state;
}
function commit(state){
  const {clock}=state;
  const any=clock.days.length||clock.archive||Object.keys(clock.reviews).length||
    [...groups.values(),'labs','evidence'].some(key=>Object.keys(state[key]).length);
  const next=any?JSON.stringify(state):'';
  if(next===memory)return;
  memory=next;
  if(!temporary){
    try{
      if(next)window.localStorage.setItem(learningKey,next);
      else window.localStorage.removeItem(learningKey);
    }catch{temporary=true;}
  }
  notify();
}
// Keep independent checks separate from clicks, course scores and the daily streak.
export function recordEvidence(id){
  if(!evidenceIds.includes(id))return;
  const state=parseLearning(readLearning());
  if(state.evidence[id])return;
  state.evidence[id]=true;
  commit(state);
}
const validVariant=n=>Number.isInteger(n)&&n>=0&&n<1000000;
// Only fixed choices have stable indexes. Never persist free-form questions or replies.
const hasChoice=(group,n)=>['terms','quizzes','modules'].includes(group)&&Number.isInteger(n)&&n>=0&&n<=3;
export function recordAttempt(kind,id,ok,variant){
  const group=groups.get(kind);
  if(!group||!validAttempt(group,id)||typeof ok!=='boolean')return;
  const state=parseLearning(readLearning());
  if(group==='recaps'&&!state.labs[id])return;
  if(group==='handoffs'&&!canDeliver(state))return;
  const old=state[group][id];
  state[group][id]={attempts:(old?.attempts||0)+1,correct:(old?.correct||0)+Number(ok),first:old?.first??ok,last:ok};
  if(!ok&&hasChoice(group,variant?.choice))state[group][id].choice=variant.choice;
  if(kind==='handoff'&&ok&&['brief','room'].includes(variant?.patch))state[group][id].patch=variant.patch;
  if(kind==='drill'&&validVariant(variant?.seed))state[group][id].seed=variant.seed;
  if(kind==='stage'&&helpLevel(variant?.hint)){
    const solo=state.practicum[id]?.solo||(ok&&variant.solo===true&&variant.hint===0);
    state.practicum[id]={hint:variant.hint,solo:!!solo,issue:ok?'':note(variant.issue)};
  }
  if(kind==='boat'||kind==='handoff'||kind==='station'||kind==='order'||kind==='letter'||kind==='recap'||kind==='drill'){
    const result=note(kind==='handoff'||kind==='letter'||kind==='recap'||kind==='drill'?variant?.message:variant);
    if(kind==='letter'&&validVariant(variant?.index)&&variant.index<3)state[group][id].variant=variant.index;
    const proof=ok?result:old?.proof;
    if(proof)state[group][id].proof=proof;
    if(!ok&&result)state[group][id].message=result;
  }
  if(kind==='case'){
    const record=state.challenge[id];
    const n=variant?.hints;
    record.hints=Number.isInteger(n)&&n>=0&&n<=3?n:0;
    record.solo=!!(old?.solo||(ok&&variant?.solo===true&&record.hints===0));
    const text=note(variant?.message);
    if(ok&&text)record.proof=text;
    else if(old?.proof)record.proof=old.proof;
    if(!ok&&text)record.message=text;
  }
  if(kind==='trial'&&id.endsWith('.4')&&validVariant(variant))state[group][id].variant=variant;
  state.latest={group,id};
  state.clock=logStudy(state.clock,group,id,ok);
  commit(state);
}
export function recordLab(id,hint){
  if(!validId(id))return;
  const state=parseLearning(readLearning());
  const previous=state.clock;
  state.clock=logStudy(previous,'labs',id,true);
  const update=isLab(id)&&helpLevel(hint)&&state.coaching[id]?.hint!==hint;
  if(update)state.coaching[id]={hint};
  if(!update&&state.labs[id]&&JSON.stringify(previous)===JSON.stringify(state.clock))return;
  state.labs[id]=true;
  state.latest={group:'labs',id};
  commit(state);
}
// Trial questions are scored separately. A single correct choice does
// not complete the combat objective; only a full round earns that credit.
export function recordTrialAnswer(region,index,ok,variant){
  if(Number.isInteger(index)&&index>=0&&index<=4)recordAttempt('trial',region+'.'+index,ok,variant);
}
export function recordTrialPass(region){
  const state=parseLearning(readLearning());
  state.clock=logStudy(state.clock,'trials',region,true);
  commit(state);
}
export function resetLearning(scope){
  const state=parseLearning(readLearning());
  if(scope==='journey'){
    for(const id of Object.keys(state.quizzes))if(/^j[1-6]\./.test(id))delete state.quizzes[id];
    for(const id of Object.keys(state.labs))if(/^j[1-6]$/.test(id)){
      delete state.labs[id];
      delete state.recaps[id];
      delete state.coaching[id];
    }
  }else if(scope==='world'){state.battles={};state.trials={};}
  else if(scope==='journal'){
    try{
      window.localStorage.removeItem(draftKey);
      for(const t of tickets)window.localStorage.removeItem(draftName(t.id));
    }catch{/* storage disabled */}
    commit(parseLearning(''));
    return;
  }
  else return;
  state.clock=resetClock(state.clock,scope);
  if(state.latest&&!state[state.latest.group][state.latest.id])state.latest=null;
  commit(state);
}
