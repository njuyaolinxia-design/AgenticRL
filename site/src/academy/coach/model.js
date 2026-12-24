import {labCatalog} from '../labCatalog.js';
import {strands} from '../studyPath.js';

const labs=new Map(labCatalog.map(lab=>[lab.id,lab]));
export const isLab=id=>labs.has(id);
export const realmOf=id=>strands.find(t=>t.lab===id)?.realm;
export const labLink=(id,mode='1')=>labs.get(id).path.replace('#lab','?coach='+mode+'#lab');
// An identical URL ending in #lab only scrolls. Alternate the query on
// consecutive replays so even a same-mode replay starts a new simulator.
export function replayLink(id,mode,search){
  const path=labLink(id,mode);
  return search==='?coach='+mode?path.replace('#lab','&again=1#lab'):path;
}
export const levels=['未用提示','看过思路','看过操作'];
export const helpLevel=n=>Number.isInteger(n)&&n>=0&&n<=2;
export function newRound(id){
  return {pending:labs.get(id).steps.map((_,i)=>i),hint:0,peak:0,reason:'',started:false};
}
// Comparisons work in either order. Only rising edges count, never initial
// control values, a reminder, or state left on screen across a reset.
export function observe(round,previous,checks,state,guide,id,active){
  const pending=round.pending.filter(i=>previous[i]||!checks[i]);
  const step=guide(id,state,pending);
  const changed=round.key!==step.key||pending.length!==round.pending.length;
  const mistake=active&&step.wrong&&pending.length;
  const next={...round,pending,key:step.key,started:true};
  if(changed||(!step.wrong&&round.reason==='wrong')){
    next.hint=0;
    next.reason='';
  }
  return mistake?assist(next,Math.max(next.hint,1),'wrong'):next;
}
export function assist(round,hint,reason='asked'){
  if(!round.pending.length||!helpLevel(hint))return round;
  return {...round,hint,peak:Math.max(round.peak,hint),reason};
}
export function paceOf(saved,id){
  const last=saved.recaps?.[id];
  const error=last?.last===false||strands.some(t=>t.lab===id&&t.ids.some(key=>
    (saved.quizzes?.[key]||saved.terms?.[key])?.last===false));
  if(error)return {wait:12,lead:'上次有题没想通，咱们慢一点。'};
  if(last?.last&&saved.coaching?.[id]?.hint===0)return {wait:36,lead:'上次没用提示就做到了，先自己试试。'};
  if(saved.coaching?.[id]?.hint===2)return {wait:18,lead:'上回看过操作，这次先自己找一找。'};
  return {wait:22,lead:''};
}
export function recommendLab(saved){
  const pick=fn=>labCatalog.find(({id})=>fn(id));
  const fix=pick(id=>saved.recaps[id]?.last===false);
  const misses=strands.find(t=>t.ids.some(id=>(saved.quizzes?.[id]||saved.terms?.[id])?.last===false));
  const first=pick(id=>!saved.labs[id]);
  const recap=pick(id=>saved.labs[id]&&!saved.recaps[id]);
  const recent=saved.latest?.group==='labs'&&labs.get(saved.latest.id);
  const solo=pick(id=>saved.coaching[id]?.hint>0);
  if(fix)return {lab:fix,mode:'1',why:'上回复盘有个疑点，带着它再做一遍。'};
  if(misses)return {lab:labs.get(misses.lab),mode:'1',why:'有道相关的错题。'+misses.prompt};
  if(recent&&!saved.recaps[recent.id])return {lab:recent,mode:'review',why:'刚做完实验，换个例子试试。'};
  if(first)return {lab:first,mode:'1',why:first.id==='j1'?'先划一桨，看看一次选择会留下什么。':'接着练下一项，卡住就问师父。'};
  if(recap)return {lab:recap,mode:'review',why:'实验已经完成，试着把观察用到新场景。'};
  return {lab:solo||labs.get('s6'),mode:'solo',why:solo?'上次看过提示，这回自己重现一次。':'全部复盘通过，试试独立排查一次中断。'};
}
