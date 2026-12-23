// Each scored activity has one bounded record. Never infer answers from a
// page visit, a lantern or a replayable world star. Only counts and outcomes are stored locally.
export const learningKey='arl.learning.v1';
const groups=new Map([['term','terms'],['quiz','quizzes'],['battle','battles']]);
const validId=id=>typeof id==='string'&&/^[a-z][a-z0-9]{0,24}(?:\.[0-9])?$/.test(id)&&!Object.hasOwn(Object.prototype,id);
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

export function parseLearning(raw){
  const state={terms:{},quizzes:{},battles:{},labs:{},latest:null};
  let value;
  try{value=raw&&JSON.parse(raw);}catch{return state;}
  if(!value||typeof value!=='object')return state;
  for(const group of groups.values()){
    for(const [id,item] of Object.entries(value[group]||{})){
      if(!validId(id)||!item)continue;
      const {attempts,correct,first,last}=item;
      if(!Number.isSafeInteger(attempts)||attempts<1||!Number.isSafeInteger(correct)||
        typeof first!=='boolean'||typeof last!=='boolean'||(attempts===1&&first!==last))continue;
      const hits=Number(first)+(attempts>1?Number(last):0);
      if(correct<hits||correct>hits+Math.max(0,attempts-2))continue;
      state[group][id]={attempts,correct,first,last};
    }
  }
  for(const [id,done] of Object.entries(value.labs||{}))if(validId(id)&&done===true)state.labs[id]=true;
  const {group,id}=value.latest||{};
  if(Object.hasOwn(state,group)&&validId(id)&&state[group]?.[id])state.latest={group,id};
  return state;
}
function commit(state){
  const next=Object.keys(state).some(key=>key!=='latest'&&Object.keys(state[key]).length)?JSON.stringify(state):'';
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
export function recordAttempt(kind,id,ok){
  const group=groups.get(kind);
  if(!group||!validId(id)||typeof ok!=='boolean')return;
  const state=parseLearning(readLearning());
  const old=state[group][id];
  state[group][id]={attempts:(old?.attempts||0)+1,correct:(old?.correct||0)+Number(ok),first:old?.first??ok,last:ok};
  state.latest={group,id};
  commit(state);
}
export function recordLab(id){
  if(!validId(id))return;
  const state=parseLearning(readLearning());
  if(state.labs[id])return;
  state.labs[id]=true;
  state.latest={group:'labs',id};
  commit(state);
}
export function resetLearning(scope){
  const state=parseLearning(readLearning());
  if(scope==='journey'){
    for(const id of Object.keys(state.quizzes))if(/^j[1-6]\./.test(id))delete state.quizzes[id];
    for(const id of Object.keys(state.labs))if(/^j[1-6]$/.test(id))delete state.labs[id];
  }else if(scope==='world')state.battles={};
  else if(scope==='journal'){commit(parseLearning(''));return;}
  else return;
  if(state.latest&&!state[state.latest.group][state.latest.id])state.latest=null;
  commit(state);
}
