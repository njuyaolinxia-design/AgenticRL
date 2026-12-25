import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {cultivation} from './src/academy/cultivation.js';
import {accuracy, journal} from './src/academy/journal.js';
import {learningKey, parseLearning, readLearning, recordAttempt, recordEvidence, resetLearning} from './src/academy/learning.js';
import {describeProgress} from './src/academy/progress.js';
import {localDay, logStudy} from './src/academy/studyClock.js';
import {describe, storageKey} from './src/academy/world/progress.js';
import {regions} from './src/academy/world/regions.js';
import {guide} from './src/academy/volume/guide.js';
import {activities, audit, boatPath, boatPlan, isBoat, stops} from './src/academy/volume/route.js';
import {capacity, gradeIncident, incident, inspectReport, learn, middle, samples, speed} from './src/academy/volume/model.js';

const ids=regions.map(r=>r.id);
assert.equal(ids.length,8);
assert.deepEqual(Object.keys(guide),ids);
assert.deepEqual(stops.map(s=>s.id),ids);
assert.deepEqual(stops.map(s=>s.label),regions.map(r=>r.skill));
assert.deepEqual(activities,[...stops,audit]);
assert.equal(audit.id,'audit');
assert.equal(audit.topic,'peak');
for(const {id,place} of regions){
  const stop=stops.find(s=>s.id===id);
  assert.equal(stop.place,place);
  assert.equal(stop.topic,id);
  for(const key of ['title','goal','explain','example','task','answer','bridge']){
    assert(guide[id][key]?.trim(),id+' 缺少 '+key);
  }
  assert(guide[id].links.length>=2);
  for(const {label,path} of guide[id].links){
    assert(label.trim() && /^\/(?!\/)/.test(path),id+' 的课程链接');
  }
}
for(const item of activities){
  assert(isBoat(item.id));
  assert.equal(item.path,boatPath(item.id));
  assert.equal(item.path,item.id==='audit'?'/volume/?realm=audit#lesson':'/?realm='+item.id+'&step=lab#room');
  assert(item.title&&item.hint&&item.guide.startsWith('/'));
}
for(const key of ['','toString','unknown','__proto__',null])assert(!isBoat(key));

// Reserve eight pages up front. Rounding the combined length would miss
// the extra page on *each* boat as 16 tokens become 17.
assert.deepEqual(capacity(16,24),{pages:1,free:24,used:24,max:24});
assert.deepEqual(capacity(17,13),{pages:2,free:24,used:26,max:12});
for(const length of [1,15,16,17,31,32,33,65,384,385]){
  const {max,pages,free}=capacity(length,1);
  assert(pages*16>=length && (pages-1)*16<length);
  assert(capacity(length,max).used<=free);
  assert(capacity(length,max+1).used>free);
}
const baseline=Object.freeze([106,100,97]);
const optimized=Object.freeze([80,115,76]);
assert.equal(middle([11,98,2]),11);
assert.deepEqual(speed(baseline,optimized,128),
  {first:100,last:80,before:1280,after:1600,ratio:1.25});
assert.deepEqual(samples.map(s=>s.valid*1000/middle(s.times)),[1280,1600,1920,1600]);
assert.deepEqual(samples.filter(s=>s.size===128&&s.valid===128&&s.same),samples.slice(0,2));

// Derive the diagnosis from the raw rows instead of trusting the answer key.
const diagnoses=new Set();
const batches=new Set();
for(const seed of [...Array.from({length:48},(_,i)=>i),12345,1000000]){
  const t=incident(seed);
  assert.deepEqual(incident(seed),t);
  assert(t.batch>=5 && t.batch<=8);
  assert.equal(t.version,t.batch-1);
  const expected=[1,2,3,4].map(n=>'B0'+t.batch+'-0'+n);
  assert(t.records.every(r=>expected.includes(r.id)));
  const missing=expected.filter(id=>!t.records.some(r=>r.id===id&&r.v===t.version));
  assert.deepEqual(missing,[t.bad]);
  const duplicate=new Set(t.records.map(r=>r.id)).size<t.records.length;
  const stale=t.records.some(r=>r.v<t.version);
  const issue=stale?'stale':duplicate?'duplicate':'missing';
  assert.equal(issue,t.kind);
  assert.equal(t.records.length,issue==='missing'?3:4);
  diagnoses.add(issue);
  batches.add(t.batch);
  const eligible=t.choices.filter(r=>r.total===128 && r.valid===128 && r.matched && r.time<t.base);
  assert.equal(eligible.length,1);
  const [run]=eligible;
  const throughput=run.valid*1000/run.time;
  assert.equal(t.throughput,throughput);
  const fix=stale?'regenerate':'lookup';
  const entry={bad:missing[0],issue,fix,resume:t.batch,plan:run.type,throughput,rollback:'stop'};
  const [pass,summary]=gradeIncident(t,entry);
  assert(pass && summary.includes(t.bad));
  assert(gradeIncident(t,{...entry,throughput:String(Math.round(throughput))})[0]);
  const reject=(patch,review)=>{
    const [ok,reason,topic]=gradeIncident(t,{...entry,...patch});
    assert.equal(ok,false,JSON.stringify({seed,patch}));
    assert(reason?.trim());
    assert.equal(topic,review);
  };
  reject({bad:expected.find(id=>id!==t.bad)},'mill');
  reject({issue:stale?'missing':'stale'},'mill');
  reject({fix:stale?'lookup':'regenerate'},'gate');
  reject({resume:t.batch-1},'tower');
  reject({resume:t.batch+1},'tower');
  for(const row of t.choices.filter(r=>r!==run))reject({plan:row.type},'peak');
  for(const v of [throughput+1,throughput/1000,undefined,null,'','NaN',Infinity])reject({throughput:v},'peak');
  reject({rollback:'continue'},'bamboo');
}
assert.equal(batches.size,4);
assert.deepEqual([...diagnoses].sort(),['duplicate','missing','stale']);

const report={
  schema:'wendao.boat.v1',seed:42,steps:8,batch:16,version:8,accepted:128,
  eval_size:256,before:136,after:220,
  faults:{duplicate:'B03-01',missing:'B03-02',stale:'B03-03'},
  repaired:true,resume_equal:true,exercise_passed:false,
  benchmark:{count:128,repeats:30,same_result:true,baseline_ms:baseline,optimized_ms:optimized},
};
assert.deepEqual(inspectReport(report),{...speed(baseline,optimized,128),code:false});
assert.equal(inspectReport({...report,exercise_passed:true}).code,true);
assert.equal(inspectReport({...report,exercise_passed:'true'}).code,false);
const withTiming=change=>({...report,benchmark:{...report.benchmark,...change}});
// A slower but correctly measured result is valid evidence.
assert.equal(inspectReport(withTiming({optimized_ms:[180,200,250]})).ratio,.5);
const invalid=value=>assert(inspectReport(value).error?.trim(),'应拒绝不完整或矛盾的报告');
for(const value of [null,{},[],undefined])invalid(value);
for(const key of Object.keys(report).filter(k=>k!=='exercise_passed'))invalid({...report,[key]:null});
for(const key of Object.keys(report.faults))invalid({...report,faults:{...report.faults,[key]:'B03-04'}});
for(const patch of [{seed:41},{accepted:127},{after:256},{repaired:1},{resume_equal:'true'}])invalid({...report,...patch});
for(const patch of [{count:64},{same_result:false}])invalid(withTiming(patch));
for(const values of [[],[1,2],[1,2,3,4],[1,0,2],[1,-2,3],[1,'2',3],[1,NaN,3],
  [1,Infinity,3],[1,1e9,3],[Number.MIN_VALUE,Number.MIN_VALUE,1]]){
  for(const field of ['baseline_ms','optimized_ms'])invalid(withTiming({[field]:values}));
}

// Run the learner's actual CPU package and check the browser's training curve
// against each committed update, including the repaired batch and v4 restart.
const curve=learn(8);
assert.equal(curve.length,9);
assert.deepEqual(learn(0),[{step:0,rock:.5,open:.5,test:136,hits:0}]);
assert.deepEqual(learn(4),curve.slice(0,5));
assert(learn(8,0).every(r=>r.rock===.5&&r.open===.5&&r.test===136));
const slow=learn(1,.5)[1];
assert(slow.rock>.5&&slow.rock<curve[1].rock&&slow.open<.5&&slow.open>curve[1].open);
const temp=mkdtempSync(join(tmpdir(),'wendao-boat-'));
try{
  const script=fileURLToPath(new URL('./static/labs/boat/boat.py',import.meta.url));
  const out=join(temp,'run');
  execFileSync('python3',['-B','-X','utf8',script,'--out',out],{cwd:temp,timeout:20000});
  const read=file=>readFileSync(join(out,file),'utf8');
  const actual=JSON.parse(read('report.json'));
  const b=actual.benchmark;
  assert.deepEqual(inspectReport(actual),{...speed(b.baseline_ms,b.optimized_ms,b.count),code:false});
  assert.equal(curve[0].test,actual.before);
  assert.equal(curve.at(-1).test,actual.after);
  const events=read('events.jsonl').trim().split('\n').map(line=>JSON.parse(line));
  const updates=events.filter(e=>e.event==='updated');
  assert.equal(updates.length,actual.steps);
  for(const [i,e] of updates.entries()){
    const row=curve[i+1];
    assert.equal(row.step,e.version);
    assert.equal(row.hits,e.hits);
    assert.equal(row.step*actual.batch,e.accepted);
    for(const [scene,key] of [['礁石','rock'],['开阔','open']]){
      assert(Math.abs(row[key]-1/(1+Math.exp(-e.weights[scene])))<1e-12,'v'+e.version+' '+scene);
    }
  }
}finally{
  rmSync(temp,{recursive:true,force:true});
}

// Old saves, out-of-order study, a failed retry and separate CPU evidence.
const blank=boatPlan({});
assert.equal(blank.path,boatPath('ferry'));
assert(!blank.complete&&!blank.exam&&!blank.cpu&&!blank.code);
const passed={last:true,correct:1};
const failed={last:false,correct:1};
const voyages={};
for(const [i,stage] of activities.entries()){
  const plan=boatPlan({voyages});
  assert.equal(plan.done,i);
  assert.equal(plan.next.id,stage.id);
  assert.equal(plan.path,stage.path);
  assert(!plan.complete&&!plan.exam);
  voyages[stage.id]=passed;
}
const complete=boatPlan({voyages});
assert.equal(complete.done,8);
assert(complete.complete&&complete.exam&&!complete.cpu&&!complete.code);
assert.equal(complete.path,'/volume/#workshop');
assert.equal(boatPlan({voyages,evidence:{boatcpu:true,boatcode:true}}).path,'/volume/#handoff');
const review=boatPlan({voyages:{...voyages,mill:undefined,lake:failed}});
assert.equal(review.next.id,'lake');
assert.equal(review.done,6);
assert(review.exam&&!review.complete);
const local=boatPlan({evidence:{boatcpu:true,boatcode:true},voyages:{audit:failed}});
assert(local.cpu&&local.code&&!local.exam&&!local.complete);
assert.equal(local.next.id,'audit');
assert.equal(local.done,0);

// Always re-read the serialized save. Voyage scores feed the practice slot
// and review queue, independently of course grades, map seals and CPU work.
const store=new Map();
globalThis.window={localStorage:{
  getItem:key=>store.get(key)??null,
  setItem:(key,value)=>store.set(key,value),
  removeItem:key=>store.delete(key),
}};
const saved=()=>parseLearning(readLearning());
const today=localDay();
const course=describeProgress('000000');
const world=describe(store.get(storageKey));
const book=()=>journal(saved(),course,world);
const schedule=(day=today)=>cultivation(book(),saved(),world,day);
const original=book();
assert.deepEqual(original.byGroup.voyages.map(t=>t.id),activities.map(t=>t.id));
const damaged=parseLearning(JSON.stringify({
  voyages:{ferry:{attempts:1,correct:0,first:true,last:true},unknown:{attempts:1,correct:1,first:true,last:true}},
  latest:{group:'voyages',id:'unknown'},
}));
assert.deepEqual(damaged.voyages,{});
assert.equal(damaged.latest,null);
recordAttempt('boat','unknown',true);
recordAttempt('boat','ferry',1);
assert(!store.has(learningKey));

recordAttempt('boat','mill',false,'<核对编号>\n'+'错'.repeat(200));
const issue=saved().voyages.mill;
assert.equal(issue.message.length,160);
assert(!/[<>\n]/.test(issue.message));
assert.deepEqual(saved().latest,{group:'voyages',id:'mill'});
assert.deepEqual(saved().clock.reviews['voyages.mill'],{stage:0,due:today,retry:true});
const missed=schedule();
assert.equal(missed.today.count,0);
assert.equal(missed.weak[0].hint,issue.message);
assert.equal(missed.goals[1].task.id,'mill');
assert(missed.goals[1].review&&!missed.goals[1].done);
for(const item of [book().next,missed.next,missed.due[0],boatPlan(saved()).next]){
  assert.equal(item.path,boatPath('mill'));
}

const proof='已核对 16 份回执';
recordAttempt('boat','mill',true,proof);
assert.deepEqual(saved().voyages.mill,{attempts:2,correct:1,first:false,last:true,proof});
const corrected=schedule();
assert.equal(corrected.weak.length,0);
assert.equal(corrected.fixed[0].id,'mill');
assert.equal(corrected.due.length,0);
assert.deepEqual(corrected.upcoming[0].review,{stage:0,due:today+1});
assert.equal(corrected.today.count,1);
assert.equal(corrected.today.lab,'voyages.mill');
assert.equal(corrected.next.path,boatPath('ferry'));
assert.deepEqual(accuracy(book().byGroup.voyages),{first:0,seen:1,attempts:2,correct:1,rate:0});
const tomorrow=schedule(today+1);
assert.equal(tomorrow.today.count,0);
assert.equal(tomorrow.goals[1].task.path,boatPath('mill'));
assert(tomorrow.goals[1].review&&!tomorrow.goals[1].done);
const spaced=logStudy(saved().clock,'voyages','mill',true,today+1);
assert.deepEqual(spaced.reviews['voyages.mill'],{stage:1,due:today+4});
recordAttempt('boat','mill',false,'再次漏收');
assert.equal(saved().voyages.mill.proof,proof);
assert.equal(schedule().next.path,boatPath('mill'));
assert.equal(boatPlan(saved()).done,0);

for(const t of activities)recordAttempt('boat',t.id,true,'已完成');
assert.equal(book().next.path,'/volume/#workshop');
assert.equal(schedule().next.path,'/volume/#workshop');
assert.equal(schedule().today.count,1);
assert.equal(schedule().upcoming.length,activities.length);
assert.deepEqual(book().quiz,original.quiz);
assert.deepEqual(book().completed,original.completed);
assert.deepEqual([...store.keys()],[learningKey]);
assert(boatPlan(saved()).complete&&!boatPlan(saved()).cpu);
recordAttempt('boat','audit',false,'重新计算有效吞吐');
assert.equal(schedule().next.path,boatPath('audit'));
assert(!boatPlan(saved()).exam);
recordAttempt('boat','audit',true,'已核对');
const previous=saved();
recordEvidence('boatcpu');
assert(boatPlan(saved()).cpu&&!boatPlan(saved()).code);
recordEvidence('boatcode');
for(const scope of ['journey','world']){
  resetLearning(scope);
  assert.deepEqual(saved().voyages,previous.voyages);
  assert.deepEqual(saved().clock,previous.clock);
  assert(boatPlan(saved()).code&&boatPlan(saved()).cpu);
}
resetLearning('journal');
assert(!store.has(learningKey));
assert.deepEqual(boatPlan(saved()),blank);
assert.equal(schedule().upcoming.length,0);
console.log('第一卷 · 八境课程、分页容量、有效吞吐、工单 50 个种子、Python 与网页逐批对照、手记纠错和间隔复习通过');
