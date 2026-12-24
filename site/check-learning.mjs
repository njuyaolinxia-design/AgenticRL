import assert from 'node:assert/strict';
import {learningKey,parseLearning,readLearning,recordAttempt,recordLab,resetLearning,subscribeLearning} from './src/academy/learning.js';
import {describeProgress,progressActions} from './src/academy/progress.js';
import {clearWorld,describe} from './src/academy/world/progress.js';
import {byId,regions,totalMoves} from './src/academy/world/regions.js';
import {glossary} from './src/academy/glossary.js';
import {termQuestions} from './src/academy/termQuestions.js';
import {curriculum} from './src/academy/curriculum.js';
import {accuracy,journal} from './src/academy/journal.js';

const storage=new Map();
const tab=new EventTarget();
globalThis.window=tab;
const readOnly=()=>{throw new Error('storage denied');};
const localStorage=tab.localStorage={
  getItem:key=>storage.get(key)??null,
  setItem:(key,val)=>storage.set(key,val),
  removeItem:key=>storage.delete(key),
};
const course=grades=>describeProgress(grades||'000000');
const world=scores=>describe(JSON.stringify({edition:2,scores}));
const saved=()=>parseLearning(readLearning());
const report=(grades,scores)=>journal(saved(),course(grades),world(scores));

assert.deepEqual(Object.keys(termQuestions).sort(),Object.keys(glossary).sort());
for(const [id,{prompt,choices,correct,reason}] of Object.entries(termQuestions)){
  assert(prompt&&reason&&choices[correct],id);
  assert.equal(new Set(choices).size,3,id);
}
const blank=report();
assert.equal(blank.all.length,92);
assert.equal(blank.areas.flatMap(a=>a.items).length,blank.all.length);
assert.equal(new Set(blank.all.map(t=>t.group+'/'+t.id)).size,blank.all.length);
assert(blank.all.every(t=>byId(t.topic)&&t.title&&t.hint&&t.path.startsWith('/')));
assert.equal(blank.quiz.rate,null);
assert.equal(blank.weak.length,0);
assert.equal(blank.next.path,'/journey/1/');
assert.equal(report('100000').next.path,'/journey/1/?question=2#quiz');
const old=report('220000',{ferry:3});
assert.equal(old.quiz.seen,0);
assert.equal(old.weak.length,0);
assert.equal(old.completed.quizzes,4);
assert.equal(old.completed.battles,3);
assert.equal(old.next.path,'/journey/3/');
assert(!storage.has(learningKey));

let count=0;
const off=subscribeLearning(()=>count++);
recordLab('j1');
recordLab('j1');
assert.equal(count,1);
assert.equal(report().next.id,'j1.0');
recordAttempt('quiz','j1.0',false);
assert.equal(report().quiz.rate,0);
assert.equal(report().next.path,'/journey/1/?question=1#quiz');
recordAttempt('quiz','j1.0',true);
recordAttempt('quiz','j1.1',true);
assert.deepEqual(report('200000').quiz,{rate:50,seen:2,first:1,attempts:3,correct:2});
assert.equal(report('200000').weak.length,0);
assert.equal(report('200000').fixed.length,1);
assert.equal(report('200000').next.path,'/world/?realm=ferry&battle=1&move=1');
recordAttempt('term','kv',false);
assert.equal(report('200000').next.path,'/glossary/?test=kv#kv');
recordAttempt('term','kv',true);
assert.equal(report('200000').next.path,'/docs/advanced/inference/#lab');
const termStats=accuracy(report().byGroup.terms);
assert.equal(termStats.seen,1);
assert.equal(termStats.rate,0);
assert.equal(report().quiz.rate,50);
recordAttempt('battle','mill.1',false);
recordAttempt('battle','mill.1',false);
recordAttempt('term','mean',false);
assert.equal(report('200000',{mill:1}).next.path,'/world/?realm=mill&battle=1&move=2');
assert(report('200000',{mill:1}).byGroup.battles.find(t=>t.id==='mill.2').locked);
recordAttempt('battle','mill.1',true);
assert.equal(report('200000',{mill:2}).next.id,'mean');
recordLab('s1');
recordAttempt('quiz','uni',true);
progressActions().reset();
assert.deepEqual(saved().labs,{s1:true});
assert.deepEqual(Object.keys(saved().quizzes),['uni']);
assert(saved().terms.kv&&saved().battles['mill.1']);
clearWorld();
assert.deepEqual(saved().battles,{});
assert(saved().terms.kv&&saved().labs.s1);
const before=count;
tab.dispatchEvent(Object.assign(new Event('storage'),{key:'another'}));
assert.equal(before,count);
tab.dispatchEvent(Object.assign(new Event('storage'),{key:learningKey}));
assert.equal(before+1,count);
off();
resetLearning('journal');
assert(!storage.has(learningKey));
assert.equal(storage.get('arl.academy.v1'),'000000');

for(const invalid of ['{','false','{"terms":{"kv":{"attempts":-3}}}','{"terms":{"kv":{"attempts":1,"correct":1,"first":false,"last":true}}}']){
  assert.deepEqual(parseLearning(invalid),parseLearning(''));
}
for(const {group,id} of blank.all){
  if(group==='labs')recordLab(id);
  else recordAttempt({terms:'term',quizzes:'quiz',battles:'battle'}[group],id,true);
}
const full=report('222222',Object.fromEntries(regions.map(r=>[r.id,r.moves.length])));
assert.deepEqual(full.completed,{terms:35,labs:17,quizzes:14,battles:totalMoves});
assert.equal(full.next.path,'/map/#m2');
const completeWorld=describe(JSON.stringify({edition:3,scores:Object.fromEntries(regions.map(r=>[r.id,r.moves.length])),
  trials:Object.fromEntries(regions.map(r=>[r.id,{attempts:1,best:3}]))}));
const records=saved();
const route=curriculum(records,course('222222'),completeWorld);
assert.equal(route.done,31);
for(const {id} of full.byGroup.modules)records.modules[id]={attempts:1,correct:1,first:true,last:true};
assert.equal(journal(records,course('222222'),completeWorld).next.path,'/missions/');
for(const step of route.items.flatMap(s=>s.steps))if(step.kind==='evidence')records.evidence[step.key]=true;
assert.equal(journal(records,course('222222'),completeWorld).next.path,'/projects/verl/?stage=source');
for(const {id} of full.byGroup.project)records.project[id]={attempts:1,correct:1,first:true,last:true};
assert.equal(journal(records,course('222222'),completeWorld).next.path,'/engineer/?station=duty');
for(const {id} of full.byGroup.engineer)records.engineer[id]={attempts:1,correct:1,first:true,last:true};
assert.equal(journal(records,course('222222'),completeWorld).next.path,'/challenge/?case=signal');
for(const {id} of full.byGroup.challenge)records.challenge[id]={attempts:1,correct:1,first:true,last:true};
assert.equal(journal(records,course('222222'),completeWorld).next.path,'/growth/?order=receipt#orders');
for(const {id} of full.byGroup.orders)records.orders[id]={attempts:1,correct:1,first:true,last:true};
assert.equal(journal(records,course('222222'),completeWorld).next.path,'/docs/advanced/capstone/');
assert.equal(full.quiz.rate,100);
assert.equal(full.areas.filter(t=>t.done!==t.items.length).length,0);
resetLearning('journal');

for(const op of ['setItem','getItem']){
  const store=await import('./src/academy/learning.js?'+op);
  tab.localStorage={...localStorage,[op]:readOnly};
  store.recordAttempt('quiz','j1.0',false);
  store.recordAttempt('quiz','j1.0',true);
  store.recordLab('s1');
  assert(store.learningTemporary());
  assert.equal(store.parseLearning(store.readLearning()).quizzes['j1.0'].attempts,2);
  assert.equal(store.parseLearning(store.readLearning()).labs.s1,true);
  assert(!storage.has(learningKey));
}
delete globalThis.window;
console.log('OK 修炼手记 · 92 项归类、首答与重试、推荐、原题复练、旧档及存储异常');
