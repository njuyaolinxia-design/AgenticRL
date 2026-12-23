import {resetLearning} from './learning.js';
// Preserve the six original scores. Attach a bookmark only to the exact
// scorecard it belongs to, so resets and older clients cannot revive it.
const gradesKey='arl.academy.v1';
const bookmarkKey='arl.academy.berth.v1';
const blank='000000';
const listeners=new Set();
let local=blank;
let temporary=false;
export const serverProgress=()=>blank;

export function readProgress(){
  if(temporary)return local;
  try{
    const grades=window.localStorage.getItem(gradesKey);
    const marker=window.localStorage.getItem(bookmarkKey);
    local=/^[012]{6}$/.test(grades)?grades:blank;
    if(grades===local&&/^[012]{6}[1-6]$/.test(marker)&&marker.startsWith(grades))local=marker;
  }catch{temporary=true;}
  return local;
}

function notify(){listeners.forEach(listener=>listener());}
function sync(event){
  if(!event.key||event.key===gradesKey||event.key===bookmarkKey)notify();
}
export function subscribeProgress(listener){
  if(!listeners.size)window.addEventListener('storage',sync);
  listeners.add(listener);
  return ()=>{
    listeners.delete(listener);
    if(!listeners.size)window.removeEventListener('storage',sync);
  };
}

function save(grades,marker){
  local=grades+(marker||'');
  if(!temporary){
    try{
      if(window.localStorage.getItem(gradesKey)!==grades)window.localStorage.setItem(gradesKey,grades);
      if(marker)window.localStorage.setItem(bookmarkKey,local);
      else window.localStorage.removeItem(bookmarkKey);
    }catch{temporary=true;}
  }
  notify();
}

export function describeProgress(snapshot){
  const grades=snapshot.slice(0,6);
  const levels=[...grades].map(Number);
  const count=levels.filter(n=>n===2).length;
  const last=Number(snapshot[6])||0;
  // The main route always starts at the first unlit lantern. A detour
  // can have its own resume link without changing the order of the six.
  const next=levels.findIndex(n=>n!==2)+1;
  const recent=last!==next&&levels[last-1]<2?last:0;
  return {levels,count,next,berth:next||6,recent,started:!!last||grades!==blank};
}

function visit(id){
  const current=readProgress();
  if(current[id-1]==='2'||current[6]===String(id))return;
  save(current.slice(0,6),id);
}
function earn(id,n){
  const grades=readProgress().slice(0,6);
  if(Number(grades[id-1])>=n)return;
  save(grades.slice(0,id-1)+n+grades.slice(id),id);
}
function reset(){resetLearning('journey');save(blank,0);}
export function progressActions(){return {earn,visit,reset,volatile:temporary};}
