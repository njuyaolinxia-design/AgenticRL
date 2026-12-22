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
  // Old records have no bookmark. Prefer an unfinished quiz, then the first gap.
  const start=last||grades.indexOf('1')+1||1;
  let next=0;
  for(let offset=0;offset<6;offset++){
    const i=(start-1+offset)%6;
    if(levels[i]!==2){next=i+1;break;}
  }
  return {levels,count,next,berth:next||6,started:!!last||grades!==blank};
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
function reset(){save(blank,0);}
export function progressActions(){return {earn,visit,reset,volatile:temporary};}
