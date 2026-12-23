import assert from 'node:assert/strict';
import {modules,stationOf,curriculum} from './src/academy/curriculum.js';
import {moduleQuiz} from './src/academy/moduleQuiz.js';
import {learningKey,parseLearning,readLearning,recordAttempt,recordLab,resetLearning} from './src/academy/learning.js';
import {localDay} from './src/academy/studyClock.js';
import {describeProgress} from './src/academy/progress.js';
import {describe} from './src/academy/world/progress.js';
import {journal,accuracy} from './src/academy/journal.js';
import {cultivation} from './src/academy/cultivation.js';

const storage=new Map();
globalThis.window={localStorage:{
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key),
}};
const RealDate=Date;
let offset=0;
globalThis.Date=class extends RealDate{
  constructor(...args){super(...(args.length?args:[2027,0,24+offset,12]));}
};
const course=describeProgress('000000'),world=describe('');
function read(){
  const saved=parseLearning(readLearning());
  const data=journal(saved,course,world);
  const plan=cultivation(data,saved,world,localDay());
  return {saved,data,plan,map:curriculum(saved,course,world)};
}
const start=localDay();
const blank=read();
assert.equal(blank.data.byGroup.modules.length,22);
assert.deepEqual(blank.saved.modules,{});
assert.equal(blank.plan.goals[0].task.id,'j1.0');
assert(!storage.has(learningKey));
for(const id of ['m0','m01','m23','m1.0','j1','__proto__',1]){
  recordAttempt('module',id,true);
  const bad={modules:{[id]:{first:true,last:true,attempts:1,correct:1}},
    latest:{group:'modules',id},clock:{reviews:{['modules.'+id]:{due:start,stage:0}}}};
  assert.deepEqual(parseLearning(JSON.stringify(bad)),blank.saved);
}
recordAttempt('module','m1','false');
assert(!storage.has(learningKey));

for(const {id} of modules){
  const key='m'+id,unit=stationOf(id);
  assert(moduleQuiz[id]);
  recordAttempt('module',key,false);
  const missed=read();
  assert.equal(missed.plan.today.count,0);
  assert.equal(missed.plan.due[0].id,key);
  assert.equal(missed.data.weak[0].id,key);
  assert.equal(missed.plan.next.path,'/map/#test'+id);
  assert(missed.plan.next.reason.includes(moduleQuiz[id].prompt));
  assert.equal(missed.plan.reading,'/map/#m'+id);
  assert.equal(missed.plan.goals[0].task.path,missed.plan.next.path);
  assert.equal(missed.plan.goals[1].task.id,unit.lab);
  assert.equal(missed.plan.goals[2].task.topic,unit.id);
  assert.equal(missed.map.checks[id].retry,true);
  recordAttempt('module',key,true);
  const fixed=read();
  assert.deepEqual(fixed.saved.modules[key],{attempts:2,correct:1,first:false,last:true});
  assert.deepEqual(fixed.saved.latest,{group:'modules',id:key});
  assert.equal(fixed.data.weak.length,0);
  assert.equal(fixed.plan.fixed[0].id,key);
  assert.equal(fixed.plan.today.know,'modules.'+key);
  assert.equal(fixed.plan.today.count,1);
  assert.equal(fixed.plan.next.id,unit.lab);
  assert.equal(fixed.plan.upcoming[0].review.due,start+1);
  assert.equal(fixed.map.checks[id].done,true);
  assert.equal(accuracy(fixed.data.byGroup.modules).rate,0);
  assert.deepEqual(fixed.data.quiz,blank.data.quiz);
  assert.deepEqual(fixed.data.completed,blank.data.completed);
  resetLearning('journal');
}

// A map answer is one knowledge credit. The first credit fixes the day's
// theme, even when a second answer comes from another part of the site.
recordAttempt('module','m2',true);
recordAttempt('quiz','j1.0',true);
recordLab('j1');
recordAttempt('battle','ferry.0',true);
assert.equal(read().plan.today.count,3);
assert.equal(read().plan.today.know,'modules.m2');
resetLearning('journey');
resetLearning('world');
assert.equal(read().plan.today.count,1);
assert.equal(read().saved.modules.m2.last,true);
offset++;
assert.equal(read().plan.due[0].path,'/map/#test2');
recordAttempt('module','m2',true);
recordAttempt('module','m2',true);
assert.deepEqual(read().saved.clock.reviews['modules.m2'],{due:start+4,stage:1});
offset++;
recordAttempt('module','m2',false);
assert.equal(read().plan.due[0].review.retry,true);
assert.equal(read().map.checks[2].done,false);
assert.equal(accuracy(read().data.byGroup.modules).rate,100);
recordAttempt('module','m2',true);
assert.deepEqual(read().saved.clock.reviews['modules.m2'],{due:start+3,stage:0});
resetLearning('journal');
assert(!storage.has(learningKey));

// An old journal keeps both its active lesson and its scheduled reviews.
recordAttempt('term','kv',true);
const legacy=JSON.parse(readLearning());
delete legacy.modules;
storage.set(learningKey,JSON.stringify(legacy));
const before=read();
recordAttempt('module','m7',true);
assert.equal(read().plan.today.know,'terms.kv');
const tasks=entry=>entry.plan.goals.map(({task,done,review})=>[task.path,done,review]);
assert.deepEqual(tasks(read()),tasks(before));
assert.deepEqual(read().saved.clock.reviews['terms.kv'],before.saved.clock.reviews['terms.kv']);
globalThis.Date=RealDate;
delete globalThis.window;
console.log('OK 地图 22 题 · 首答、订正、关联实验与八境、跨日复习、旧存档和分区重置');
