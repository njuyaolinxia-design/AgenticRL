import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {engineerProgress,stations,stationFor,draftKey,logbook} from './src/academy/engineer/route.js';
import {contrast,starter,designReport} from './src/academy/engineer/design.js';
import {rescore} from './src/academy/engineer/replayLog.js';
import {regions} from './src/academy/world/regions.js';
import {describe} from './src/academy/world/progress.js';
import {describeProgress} from './src/academy/progress.js';
import {curriculum} from './src/academy/curriculum.js';
import {glossary} from './src/academy/glossary.js';
import {journal,accuracy} from './src/academy/journal.js';
import {cultivation} from './src/academy/cultivation.js';
import {localDay} from './src/academy/studyClock.js';
import {learningKey,parseLearning,readLearning,recordAttempt,resetLearning} from './src/academy/learning.js';

assert.deepEqual(stations.flatMap(s=>s.realms).sort(),regions.map(r=>r.id).sort());
for(const realm of regions)assert.ok(stationFor(realm.id));
const sample=readFileSync('static/labs/pairs-events.jsonl','utf8');
const result={original:66,hidden:0,flexible:66};
assert.deepEqual(rescore(sample),result);
const lines=sample.trim().split('\n');
assert.deepEqual(rescore([...lines].reverse().join('\n')),result);
for(const bad of ['{}','null','?',sample+lines[0],lines.slice(1).join('\n'),lines.slice(0,-1).join('\n'),
  sample.replace('"score": 1','"score": 0'),sample.replace('"event": "dispatch"','"event": "__proto__"')]){
  assert.throws(()=>rescore(bad));
}

const fast={micro:2,lead:1,layout:'local',brief:'fast'};
const baseline={...fast,lead:0};
assert.match(contrast(baseline,fast),/104 → 64 秒/);
assert.match(contrast(fast,starter),/不能比较/);
assert.match(contrast(fast,{...baseline,layout:'split'}),/多项/);
assert.match(designReport(fast,{first:'17',save:'2',queue:'retire'},'',baseline),/对照实验/);

const values=new Map(),course=describeProgress('000000'),world=describe('');
globalThis.window={localStorage:{
  getItem:k=>values.get(k)??null,
  setItem:(k,v)=>values.set(k,v),
  removeItem:k=>values.delete(k),
}};
const day=localDay();
function state(offset=0){
  const saved=parseLearning(readLearning());
  const data=journal(saved,course,world);
  return {saved,data,plan:cultivation(data,saved,world,day+offset),path:engineerProgress(saved)};
}
const clean=state();
assert.equal(clean.path.next.id,'duty');
assert.equal(clean.path.started,false);
assert.equal(clean.data.all.length,92);
for(const bad of ['__proto__','constructor','source','DUTY','',null,12])recordAttempt('station',bad,true,'ok');
assert.deepEqual(state().saved,clean.saved);
for(const s of stations){
  assert(s.terms.every(t=>glossary[t]));
  const key='engineer.'+s.id;
  recordAttempt('station',s.id,false,'提示'+s.id);
  const failed=state();
  assert.equal(failed.plan.today.count,0);
  assert.equal(failed.plan.next.path,s.path);
  assert(failed.plan.next.reason.includes('提示'+s.id));
  assert.equal(failed.plan.goals[1].task.id,s.lab);
  assert.equal(failed.plan.goals[2].task.topic,s.topic);
  assert.equal(failed.path.done,0);
  assert(failed.plan.due[0].review.retry);
  recordAttempt('station',s.id,true,'选择'+s.id);
  const ok=state();
  assert.equal(ok.plan.today.know,key);
  assert.equal(ok.plan.fixed[0].path,s.path);
  assert.equal(ok.path.done,1);
  assert.equal(ok.plan.due.length,0);
  assert.equal(state(1).plan.due[0].path,s.path);
  assert.equal(ok.saved.engineer[s.id].message,undefined);
  assert.deepEqual(ok.data.quiz,clean.data.quiz);
  assert.equal(accuracy(ok.data.byGroup.engineer).rate,0);
  assert.equal(curriculum(ok.saved,course,world).done,0);
  recordAttempt('station',s.id,false,'订正'+s.id);
  const retry=state();
  assert.equal(retry.path.next.id,s.id);
  assert.equal(retry.path.done,1);
  assert.equal(retry.saved.engineer[s.id].proof,'选择'+s.id);
  assert(logbook(retry.path,'').includes('订正'+s.id));
  resetLearning('journal');
}
recordAttempt('stage','build',true);
const old=JSON.parse(readLearning());
delete old.engineer;
values.set(learningKey,JSON.stringify(old));
for(const s of stations){
  assert.equal(state().path.next.id,s.id);
  recordAttempt('station',s.id,true,'成果 '+s.label);
}
resetLearning('world');
resetLearning('journey');
const finished=state();
assert.equal(finished.path.path,'/engineer/#portfolio');
assert.equal(finished.saved.project.build.correct,1);
assert.equal(finished.plan.today.know,'project.build');
assert.equal(finished.path.done,5);
assert.equal(finished.data.all.length,92);
assert.equal(curriculum(finished.saved,course,world).total,64);
values.set(draftKey,'{}');
resetLearning('journal');
assert(!values.size);
console.log('OK 五站八境、旧档、订正与复习、报告、配置对照、六步日志复判');
