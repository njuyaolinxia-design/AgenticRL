import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advise} from './src/academy/tutor/advisor.js';
import {describe} from './src/academy/world/progress.js';
import {describeProgress} from './src/academy/progress.js';
import {learningKey,parseLearning,recordAttempt,resetLearning} from './src/academy/learning.js';
import {localDay} from './src/academy/studyClock.js';
import {projectProgress,stages} from './src/academy/verlProject/route.js';
import {assessHandoff,previousHandoff} from './src/academy/verlProject/handoff.js';
import {readEvents} from './src/academy/verlProject/events.js';

const text=readFileSync('static/labs/pairs-events.jsonl','utf8');
const rows=readEvents(text);
assert.deepEqual(rows.map(r=>r.signal),[5,1,4,2,3,1]);
assert.equal(rows[5].updated,301);
const [a,b]=rows[0].pairs[0];
assert.deepEqual(a.arrivals,[31,32]);
assert.deepEqual([b.sent,b.recovered,b.answer,b.value,b.score],[2,33,36,69,0]);
assert.deepEqual(readEvents(text.replaceAll('\n','\r\n')),rows);
const lines=text.trim().split('\n');
for(const [line,patch] of [[1,{key:'X'}],[17,{value:0}],[33,{key:'A:2:0:1'}],[34,{unique:16}],[36,{score:1}],[39,{advantage:null}],[301,{correct:999}]]){
  const broken=lines.slice();
  broken[line-1]=JSON.stringify({...JSON.parse(broken[line-1]),...patch});
  assert.throws(()=>readEvents(broken.join('\n')),new RegExp('第 '+line+' 行'));
}
for(const bad of ['',lines.slice(51).join('\n'),lines.slice(0,150).join('\n'),text+'{}','bad',text.replace(lines[8],'{}')]){
  assert.throws(()=>readEvents(bad));
}

const db=new Map();
globalThis.window={localStorage:{
  getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k),
}};
const saved=()=>parseLearning(db.get(learningKey));
const today=localDay();
const plan=(day=today)=>advise({saved:saved(),world:describe(''),course:describeProgress('000000')},day);
recordAttempt('handoff','verl',true);
assert.equal(db.size,0);
for(const {id} of stages){
  const message='本次验收需要核对 '+id;
  recordAttempt('stage',id,false,{hint:1,issue:message});
  assert.equal(plan().focus.hint,message);
  recordAttempt('handoff','verl',true);
  assert.deepEqual(saved().handoffs,{});
  recordAttempt('stage',id,true,{hint:2,solo:true});
  assert.deepEqual(saved().practicum[id],{solo:false,hint:2,issue:''});
  recordAttempt('stage',id,true,{hint:0,solo:true});
  assert.equal(saved().practicum[id].solo,true);
  assert.equal(saved().project[id].first,false);
}
const task=projectProgress(saved());
assert(task.complete);
assert.equal(task.rows.length,4);
recordAttempt('handoff','other',true);
assert.deepEqual(saved().handoffs,{});
recordAttempt('handoff','verl',false,{message:'先看长度上限。'});
assert.equal(plan().focus.path,'/projects/verl/#handoff');
assert.equal(plan().training.next.path,plan().focus.path);
const draft={source:'gate',patch:'brief',design:'paired',median:'11.8',decision:'canary'};
const message=assessHandoff(draft).message;
recordAttempt('handoff','verl',true,{message,patch:draft.patch});
const {handoff}=projectProgress(saved());
assert(handoff.last&&!handoff.first&&handoff.attempts===2);
assert(previousHandoff(handoff,task).includes('第 409 行'));
assert(plan(today+1).training.due.some(t=>t.group==='handoffs'));
assert.equal(plan().today.count,1);
assert.equal(plan().story.rows.some(c=>c.steps.find(s=>s.key==='battle').done),false);
assert.equal(saved().evidence.paircpu,undefined);
assert(!db.get(learningKey).includes('events.jsonl'));
resetLearning('journal');
assert.equal(db.size,0);
console.log('Project coach OK · 301 CPU events, diagnostics, independent credit, handoff, journal and review');
