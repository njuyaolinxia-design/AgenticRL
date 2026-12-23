import {useSyncExternalStore} from 'react';
import {localDay} from './studyClock.js';

// A long-running lesson may cross midnight, including a daylight-saving
// transition. Re-read the actual local calendar after sleeping or switching tabs.
const subscribers=new Set();
let timer;
function reschedule(){
  clearTimeout(timer);
  const now=new Date();
  const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
  timer=setTimeout(refresh,Math.min(midnight-now+50,60000));
}
function refresh(){
  subscribers.forEach(fn=>fn());
  if(subscribers.size)reschedule();
}
function subscribe(fn){
  subscribers.add(fn);
  if(subscribers.size===1){
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    reschedule();
  }
  return ()=>{
    subscribers.delete(fn);
    if(!subscribers.size){
      clearTimeout(timer);
      window.removeEventListener('focus',refresh);
      document.removeEventListener('visibilitychange',refresh);
    }
  };
}
const serverDay=()=>0;
export const useToday=()=>useSyncExternalStore(subscribe,localDay,serverDay);
