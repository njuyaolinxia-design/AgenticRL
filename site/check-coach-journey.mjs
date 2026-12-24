import assert from 'node:assert/strict';
import {newRound,observe,assist} from './src/academy/coach/model.js';
import {journeyGuide} from './src/academy/coach/journey.js';
import {crossing} from './src/academy/simulate.js';

const aim=name=>'[data-aim="'+name+'"]';
const checked=new Map();
let visits=0;
function visit(id,state,pending,target,wrong=false){
  const result=journeyGuide(id,Object.freeze(state),Object.freeze(pending));
  const {key,check}=result;
  assert.match(key,/^[a-z][a-zA-Z0-9]*$/);
  assert.equal(result.wrong,wrong,id+' '+key);
  if(target)assert.equal(result.target,target,id+' '+key);
  for(const text of [result.seen,result.ask,result.clue,result.action,result.target,result.lesson,check.prompt,check.why,...check.choices]){
    assert.equal(typeof text,'string');
    assert(text.length>0&&!/undefined|NaN|null|Infinity/.test(text),id+' '+text);
  }
  assert.equal(new Set(check.choices).size,3);
  assert([0,1,2].includes(check.correct));
  if(checked.has(id))assert.deepEqual(checked.get(id),check);
  else checked.set(id,check);
  visits++;
  return result;
}

// A collision is a valid observation. Cards may be opened in any order.
visit('j1',{move:null,open:[]},[0],'.exp-options');
for(const move of [0,1])for(let bits=0;bits<8;bits++){
  const open=[2,1,0].filter(i=>bits&(1<<i));
  const hidden=[0,1,2].find(i=>!open.includes(i));
  const guide=visit('j1',{move,open},bits===7?[]:[0],aim(bits===7?'turn-'+(1-move):'slip-'+hidden));
  assert(guide.seen.includes(move?'0 分':'−1 分'));
}
visit('j1',{move:0,open:[0,1,2]},[0],aim('slip-2'));

// Boat and trip deliberately put the matching choice on opposite sides.
// Answer zero is distinct from "nothing picked". Repetition changes the
// explanation without losing the help level for the same step.
for(const [step,pending,target] of [[0,[2,1,0],'boat-2'],[1,[2,1],'trip-2'],[2,[2],'count-1']]){
  const before=visit('j2',{step,pick:null},pending,aim(target));
  for(const pick of step===2?[0,2]:[1]){
    const first=visit('j2',{step,pick},pending,aim(target),true);
    const repeat=visit('j2',{step,pick,repeated:true},pending,aim(target),true);
    assert.equal(first.key,before.key);
    assert.equal(repeat.key,first.key);
    assert.notEqual(repeat.seen,first.seen);
    if(step===2)assert.match(repeat.seen,new RegExp(pick+' 趟'));
  }
  if(step<2){
    const paired=visit('j2',{step,pick:2},pending.slice(0,-1),aim('next'));
    assert.notEqual(paired.key,before.key);
  }
}
for(const received of [4,5,6]){
  const g=visit('j2',{step:2,received,pick:1},[],aim(received===6?'rewind':'receive'));
  assert(g.seen.includes(received+' 条')&&g.seen.includes((received-3)+' 趟'));
}
// Mid-panel reset or date rollover, then repeat already recorded steps.
visit('j2',{step:2,pick:null},[1,2],'.exp-reset');
visit('j2',{step:1,pick:2},[1,2],'.exp-reset');
visit('j2',{step:0,pick:null},[2],aim('boat-2'));
visit('j2',{step:0,pick:2},[2],aim('next'));
visit('j2',{step:1,pick:2},[2],aim('next'));

for(let size=0;size<=6;size++)for(let mask=0;mask<(1<<size);mask++)for(const enabled of [false,true]){
  const runs=Array.from({length:size},(_,i)=>!!(mask&(1<<i)));
  const pending=[1,0].filter(i=>!runs.includes(!!i));
  const change=pending.length===1&&enabled!==!!pending[0];
  const target=size===6?'.exp-reset':aim(change?'update':'row');
  const g=visit('j3',{enabled,runs},pending,target);
  const estimate=runs.reduce((s,run)=>run?s+(1-s)/2:s,0);
  assert(g.seen.includes('估值 '+estimate+'。'));
}
visit('j3',{enabled:false,runs:[false]},[1,0],'.exp-reset');
visit('j3',{enabled:false,runs:[]},[1],aim('update'));
for(let step=0;step<=3;step++)for(let discount=0;discount<=10;discount++){
  const pending=step===3&&discount!==9?[]:[0];
  const g=visit('j4',{step,discount},pending,aim(step===3?'discount':'bridge'));
  assert(g.seen.includes(discount*10+'%'));
  if(!pending.length)assert(g.lesson.includes('变成 '+discount/40));
}
assert.equal(visit('j4',{step:3,discount:0},[0],aim('discount')).key,'resetDiscount');

for(let mode=0;mode<=4;mode++){
  for(const pending of [[0,1],[1,0],[0],[1],[]]){
    const g=visit('j5',{mode},pending);
    const gap=['0.5','0.75','0.75','2/3','0.5'][mode];
    assert(g.seen.includes('均分高 '+gap));
    assert.notEqual(g.target,aim('rule-'+mode));
    if(mode!==1&&pending.includes(0))assert.equal(g.target,aim('rule-1'));
    if(mode!==4&&pending.length===1&&pending[0]===1)assert.equal(g.target,aim('rule-4'));
  }
}
for(let successes=60;successes<=80;successes+=5)for(let failures=20;failures<=100-successes;failures+=5){
  const known=successes+failures;
  const g=visit('j6',{successes,failures},known===100?[]:[0],known===100?'.exp-reset':aim('recover'));
  assert(g.seen.includes('覆盖率 '+known+'%'));
  assert(g.lesson.includes(successes+'%'));
}

// The strategy evaluation can disagree with the final training action.
// Check the live simulator at every slider setting in both directions.
for(const n of Array.from({length:12},(_,i)=>i+1))for(let g=0;g<=10;g++)for(let a=0;a<=10;a++)for(const explore of [false,true]){
  const gamma=g/10,alpha=a/10,runs=crossing({trials:n,alpha,gamma,explore});
  const curr=runs.at(-1),farTrips=runs.filter(r=>r.takeFar).length;
  const state={n,gamma,alpha,explore,curr,farTrips};
  const pending=explore?gamma===.3?[]:[1]:[1];
  const expected=!explore?'.pick-row button:last-child':
    gamma!==.3?'input[aria-label="折扣 γ"]':alpha===0?'input[aria-label="学习率 α"]':
    n<4?'input[aria-label="练习趟数"]':'input[aria-label="折扣 γ"]';
  const result=visit('crossing',state,pending,expected);
  assert(result.seen.includes('选'+curr.best));
  assert(result.seen.includes('其中 '+farTrips+' 趟'));
  if(explore)visit('crossing',state,gamma===.3?[0]:[1,0],'.pick-row button:first-child');
}
// A real three-panel sequence through the same edge detector as the hook.
// Repeated mistakes preserve a requested strong hint. A simulator reset
// keeps earlier credit, and clicking an old choice cannot skip ahead.
let round=newRound('j2');
let previous=[false,false,false];
function log(step,pick,repeated=false){
  const solved=pick===(step===2?1:2);
  const flags=[0,1,2].map(i=>step===i&&solved);
  round=observe(round,previous,flags,{step,pick,repeated,solved,received:4},journeyGuide,'j2',true);
  previous=flags;
}
log(0,1);
assert.equal(round.reason,'wrong');
round=assist(round,2);
log(0,1,true);
assert.equal(round.hint,2);
log(0,2);
assert.equal(round.hint,0);
log(1,null);
log(1,1);
log(0,null);
assert.deepEqual(round.pending,[1,2]);
log(0,2);
assert.deepEqual(round.pending,[1,2]);
log(1,null);
log(1,2);
assert.deepEqual(round.pending,[2]);
log(2,null);
log(2,0);
log(2,2);
assert.deepEqual(round.pending,[2]);
assert.equal(round.reason,'wrong');
log(2,1);
assert.deepEqual(round.pending,[]);
assert.equal(round.peak,2);

assert.deepEqual([...checked.values()].map(t=>t.correct),[1,2,0,1,2,0,1]);
console.log('OK 入门师父带练 · '+visits+' 次现场核对、重复误选、颠倒次序、重置、三次收信状态和迁移自测');
