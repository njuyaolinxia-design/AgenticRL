// Exercise the public state APIs independently of React, WebGL or a GPU.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {stages, stageFor, projectProgress, projectPath, projectUrl} from './src/academy/verlProject/route.js';
import {base, train, reference, checkReport} from './src/academy/verlProject/training.js';
import {requests, received, keyFor, inspect, repair, runs, compare, assessSpeed} from './src/academy/verlProject/bench.js';
import {regions} from './src/academy/world/regions.js';
import {describe} from './src/academy/world/progress.js';
import {describeProgress} from './src/academy/progress.js';
import {curriculum} from './src/academy/curriculum.js';
import {learningKey, parseLearning, readLearning, recordAttempt, recordEvidence, resetLearning} from './src/academy/learning.js';
import {localDay} from './src/academy/studyClock.js';
import {journal, accuracy} from './src/academy/journal.js';
import {cultivation} from './src/academy/cultivation.js';

const mapping = {
  source:['ferry','bamboo'], repair:['mill','tower'],
  speed:['kiln','gate'], build:['lake','peak'],
};
assert.deepEqual(stages.map(s=>s.id),Object.keys(mapping));
assert.deepEqual(stages.flatMap(s=>s.realms).sort(),regions.map(r=>r.id).sort());
for(const [i,s] of stages.entries()){
  assert.equal(s.number,i+1);
  assert.equal(s.path,projectPath(s.id));
  assert.equal(s.path,'/projects/verl/?stage='+s.id);
  assert.deepEqual(s.realms,mapping[s.id]);
  for(const realm of s.realms)assert.equal(stageFor(realm),s);
  assert(s.realms.includes(s.topic));
}
assert.equal(stageFor('unknown'),undefined);

// A repeated response hides a missing one even when the count looks right.
const clean={unique:16,duplicate:[],missing:[]};
assert.deepEqual(inspect(requests),clean);
assert.deepEqual(inspect([]).missing,requests);
assert.equal(new Set(requests.map(keyFor)).size,16);
assert.equal(received.length,16);
const issue={unique:15,duplicate:['A'],missing:['B']};
assert.deepEqual(inspect(received),issue);
assert.deepEqual(inspect(received.slice().reverse()),issue);
for(const id of requests){
  assert.deepEqual(inspect(requests.filter(x=>x!==id)),{unique:15,duplicate:[],missing:[id]});
  assert.deepEqual(inspect([...requests,id,id]),{unique:16,duplicate:[id],missing:[]});
}
const patch={duplicate:'A',missing:'B',action:'restore'};
for(const bad of [{duplicate:'C'},{missing:'P'},{action:'zero'},{action:'repeat'},{action:''}]){
  const result=repair({...patch,...bad});
  assert(result.error);
  assert(!result.restored);
}
const repaired=repair(patch);
assert.equal(repaired.error,'');
assert.deepEqual(repaired.summary,clean);
assert.deepEqual(repaired.restored.slice().sort(),requests);
assert.deepEqual(inspect(received),issue);

// Keep the same 64 post-warmup attempts. A shorter time alone cannot justify deployment.
const [original,faster,regress]=runs;
for(const run of runs){
  assert.equal(run.parts.reduce((a,b)=>a+b),run.median);
  assert.equal(run.median,run.times.slice().sort((a,b)=>a-b)[1]);
  assert.equal(run.rate,64/run.median);
}
assert.deepEqual(compare(faster),{gain:25,keep:true});
assert(compare(regress).gain>25);
assert.equal(compare(regress).keep,false);
assert.equal(compare({...original,rate:original.rate*1.09}).keep,false);
assert.equal(compare({...original,rate:original.rate*1.1}).keep,true);
const good={bottleneck:0,rate:'8.0',gain:'25',a:'keep',b:'revert'};
assert.equal(assessSpeed(good),'');
for(const wrong of [{rate:'10'},{bottleneck:1},{gain:'20'},{gain:'25%'},{rate:'8e0'},
                    {rate:''},{gain:NaN},{a:'revert'},{b:'keep'}]){
  assert(assessSpeed({...good,...wrong}));
}

// Two negative controls: no within-group comparison, or scoring only tool execution.
for(const config of [{...base,copies:1},{...base,reward:'tool'}]){
  const flat=train(config,6);
  assert(flat.history.every(row=>row.signal_groups===0&&row.gradient===0));
  assert.equal(flat.probability,.5);
  assert.equal(flat.evaluation.before,flat.evaluation.after);
}
assert.deepEqual(reference.evaluation,{total:16,before:9,after:15});
assert.deepEqual(reference.history.map(row=>row.signal_groups),[5,1,4,2,3,1]);
assert.equal(reference.attempts,96);
for(let pause=1;pause<6;pause++){
  const partial=train(base,pause);
  assert.deepEqual(train(base,6,partial),reference);
  assert.equal(partial.history.length,pause);
}
assert.throws(()=>train(base,2,train(base,3)));
assert.throws(()=>train(base,7));

// Run the actual downloadable file in a fresh directory. The browser only accepts
// completed, consistent reports. Neither checkpoint files nor partial runs qualify.
const folder=mkdtempSync(join(tmpdir(),'shanhe-project-'));
try{
  const script=fileURLToPath(new URL('./static/labs/verl_project.py',import.meta.url));
  const cpu=(name,...args)=>{
    const out=join(folder,name);
    execFileSync('python3',[script,'--out',out,...args],{timeout:20000});
    return JSON.parse(readFileSync(join(out,'report.json'),'utf8'));
  };
  const direct=cpu('full');
  const half=cpu('half','--stop-after','3');
  const checkpoint=join(folder,'half','checkpoint.json');
  const resumed=cpu('resumed','--resume',checkpoint);
  assert.deepEqual(resumed,direct);
  assert.equal(checkReport(direct),'');
  assert.equal(checkReport(resumed),'');
  for(const bad of [null,{},half,JSON.parse(readFileSync(checkpoint,'utf8')),
      {...direct,attempts:95},{...direct,probability:.5},{...direct,evaluation:{...direct.evaluation,after:16}},
      {...direct,incident:{...direct.incident,duplicate:['B:2:0:1']}},
      {...direct,incident:{...direct.incident,missing:[]}},
      {...direct,history:direct.history.slice(0,5)}]){
    assert(checkReport(bad));
  }
  for(let i=0;i<6;i++){
    const changed=structuredClone(direct);
    changed.history[i].gradient+=.001;
    assert(checkReport(changed));
  }
}finally{
  rmSync(folder,{recursive:true,force:true});
}

// Simulate local dates and reload the serialized save on every read.
const storage=new Map();
globalThis.window={localStorage:{
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key),
}};
const RealDate=Date;
let day=0;
globalThis.Date=class extends RealDate{
  constructor(...args){super(...(args.length?args:[2027,1,10+day,12]));}
};
const course=describeProgress('000000'),world=describe('');
function read(){
  const saved=parseLearning(readLearning());
  const data=journal(saved,course,world);
  const plan=cultivation(data,saved,world,localDay());
  return {saved,data,plan,map:curriculum(saved,course,world),project:projectProgress(saved)};
}
try{
  const blank=read();
  assert.equal(blank.data.byGroup.project.length,4);
  assert.equal(blank.data.all.length,92);
  assert.equal(blank.map.total,64);
  assert(!blank.project.started&&!blank.project.cpu&&!blank.project.complete);
  assert.equal(blank.project.path,stages[0].path);
  assert.equal(blank.plan.goals[0].task.id,'j1.0');
  for(const id of ['stage','m1','constructor','__proto__',1,null]){
    recordAttempt('stage',id,true);
    const invalid={project:{[id]:{attempts:1,correct:1,first:true,last:true}},
      latest:{group:'project',id},clock:{reviews:{['project.'+id]:{due:localDay(),stage:0}}}};
    assert.deepEqual(parseLearning(JSON.stringify(invalid)),blank.saved);
  }
  recordAttempt('stage','build','false');
  assert(!storage.has(learningKey));
  for(const stage of stages){
    const {id,path,topic,guide,lab}=stage;
    const key='project.'+id;
    recordAttempt('stage',id,false);
    const miss=read();
    assert.equal(miss.project.done,0);
    assert.equal(miss.project.path,path);
    assert(miss.project.started&&miss.project.next.retry);
    assert.equal(miss.plan.today.count,0);
    assert.equal(miss.plan.due[0].path,path);
    assert.equal(miss.data.weak[0].path,path);
    assert.equal(miss.plan.next.path,path);
    assert.equal(miss.plan.reading,guide);
    assert.equal(miss.plan.goals[0].task.path,path);
    assert.equal(miss.plan.goals[1].task.id,lab);
    assert.equal(miss.plan.goals[2].task.topic,topic);
    recordAttempt('stage',id,true);
    const fixed=read();
    assert.deepEqual(fixed.saved.project[id],{attempts:2,correct:1,first:false,last:true});
    assert.equal(fixed.plan.fixed[0].path,path);
    assert.equal(fixed.data.weak.length,0);
    assert.equal(fixed.project.done,1);
    assert.equal(fixed.plan.today.know,key);
    assert.equal(fixed.plan.today.count,1);
    assert.equal(fixed.plan.next.id,lab);
    assert.equal(accuracy(fixed.data.byGroup.project).rate,0);
    assert.deepEqual(fixed.saved.clock.reviews[key],{stage:0,due:localDay()+1});
    assert.deepEqual(fixed.data.completed,blank.data.completed);
    assert.deepEqual(fixed.data.quiz,blank.data.quiz);
    assert.equal(fixed.map.done,0);
    assert.equal(fixed.map.total,64);

    day++;
    assert.equal(read().plan.due[0].path,path);
    recordAttempt('stage',id,true);
    recordAttempt('stage',id,true);
    assert.deepEqual(read().saved.clock.reviews[key],{stage:1,due:localDay()+3});
    recordAttempt('stage',id,false);
    assert.equal(read().project.done,1,'a missed review should keep the original pass');
    assert.equal(read().project.next.id,id);
    assert(read().plan.due[0].review.retry);
    resetLearning('journal');
  }
  // Old saves should retain their reviews and daily topic until explicitly reset.
  recordAttempt('term','kv',true);
  const legacy=JSON.parse(readLearning());
  delete legacy.project;
  storage.set(learningKey,JSON.stringify(legacy));
  const old=read();
  assert(!old.project.started);
  for(const s of stages){
    assert.equal(read().project.next.id,s.id);
    recordAttempt('stage',s.id,true);
  }
  const all=read();
  assert(all.project.complete&&!all.project.cpu);
  assert.equal(all.project.done,4);
  assert.equal(all.project.path,projectUrl+'#delivery');
  assert.equal(all.plan.today.know,'terms.kv');
  assert.deepEqual(all.saved.clock.reviews['terms.kv'],legacy.clock.reviews['terms.kv']);
  recordEvidence('paircpu');
  resetLearning('journey');
  resetLearning('world');
  const kept=read();
  assert(kept.project.cpu&&kept.project.complete);
  assert.deepEqual(kept.saved.project,all.saved.project);
  assert.deepEqual(kept.saved.clock.reviews,all.saved.clock.reviews);
  assert.equal(kept.map.done,0);
  assert.deepEqual(kept.data.completed,old.data.completed);
  assert.deepEqual(kept.data.quiz,old.data.quiz);
  resetLearning('journal');
  assert.deepEqual(read().project,blank.project);
  assert(!storage.has(learningKey));
}finally{
  globalThis.Date=RealDate;
  delete globalThis.window;
}
console.log('OK verl 实战 · 四阶段八境映射、回执与性能反例、CPU 报告与断点恢复、订正与跨日复习');
