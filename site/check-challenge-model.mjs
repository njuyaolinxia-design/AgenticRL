import assert from 'node:assert/strict';
import {cases as first} from './src/academy/challenge/first.js';
import {cases as last} from './src/academy/challenge/last.js';
import {tickets,ticketFor,ticketById,draftName,challengeProgress} from './src/academy/challenge/route.js';
import {baseline,currentRun,differs,experiment,freshRound,grade,handoff,loadRound,missing,
  probe,restoreRound,shuffled,storeRound} from './src/academy/challenge/assessment.js';
import {regions} from './src/academy/world/regions.js';
import {describe} from './src/academy/world/progress.js';
import {describeProgress} from './src/academy/progress.js';
import {curriculum} from './src/academy/curriculum.js';
import {journal,accuracy} from './src/academy/journal.js';
import {cultivation} from './src/academy/cultivation.js';
import {localDay} from './src/academy/studyClock.js';
import {learningKey,parseLearning,readLearning,recordAttempt,resetLearning} from './src/academy/learning.js';

const jobs=[...first,...last].map(item=>({...ticketById(item.id),...item}));
assert.deepEqual(jobs.map(t=>t.id),['signal','memory','stream','restore']);
assert.deepEqual(tickets.flatMap(t=>t.realms).sort(),regions.map(r=>r.id).sort());
for(const region of regions)assert(ticketFor(region.id).realms.includes(region.id));
assert.equal(ticketFor('missing'),undefined);

const changes={signal:{cleanup:'suffix'},memory:{prompts:'6'},stream:{gate:'leave'},restore:{mode:'sync'}};
function solved(t,seed=0){
  const n=seed%7;
  const answers={signal:19+3*n,memory:(4+n)*(2+seed%2),stream:8+n-seed%3,restore:(3+n)*8+1};
  const q=probe(t.id,seed);
  assert.equal(q.answer,answers[t.id]);
  return experiment({...freshRound(t,seed),pins:['code','log'],prediction:'原始记录和读回的内容可能不同',
    summary:'先在隔离副本比对，发现记录不一致就暂停上线',cause:t.cause,fix:t.fix,check:t.check,
    answer:String(q.answer),config:{...baseline(t),...changes[t.id]}});
}

for(const t of jobs){
  assert.equal(t.hints.length,3);
  const initial=freshRound(t),d=solved(t);
  assert(!currentRun(t,initial));
  assert(missing(t,initial,0));
  assert.equal(!!missing(t,{...initial,pins:d.pins},0),t.number>=3);
  assert.equal(missing(t,d,2),'');
  assert.equal(differs(t,d.config).length,1);
  assert(currentRun(t,d));
  const changed={...d,config:baseline(t)};
  assert(!currentRun(t,changed));
  assert(grade(t,changed).incomplete);
  assert.equal(grade(t,experiment(changed)).part,'实验');
  let history=d;
  for(let n=0;n<6;n++)history=experiment({...history,config:n%2?d.config:baseline(t)});
  assert.equal(history.runs.length,5);
  assert.deepEqual(history.runs.at(-1),d.config);
  for(const invalid of [{pins:['log']},{runs:[]},{cause:''},{fix:''},{check:''},
    {answer:'1e2'},{answer:'  '},{answer:'-1'},...(t.number>=3?[{prediction:'几个  字'}]:[]),
    ...(t.number===4?[{summary:'不够长'}]:[])]){
    assert(grade(t,{...d,...invalid}).incomplete);
  }
  const wrong=(patch,part,page)=>{
    const attempt={...d,...patch};
    const result=grade(t,attempt);
    assert(!result.ok&&!result.solo&&result.message);
    assert.equal(result.part,part);
    assert.equal(result.page,page);
    assert.throws(()=>handoff(t,attempt));
  };
  for(const e of t.evidence.filter(e=>!t.required.includes(e.id)))wrong({pins:['log',e.id]},'证据',0);
  for(const [field,list,part,page] of [['cause',t.causes,'定位',1],['fix',t.fixes,'修复',2],['check',t.checks,'回归',2]]){
    for(const [id] of list)if(id!==t[field])wrong({[field]:id},part,page);
  }
  const other=t.controls.filter(([k])=>!Object.hasOwn(changes[t.id],k));
  for(const [key,,values] of other){
    const altered={[key]:values[1][0]};
    for(const config of [{...baseline(t),...altered},{...d.config,...altered}]){
      wrong(experiment({...d,config}),'实验',1);
    }
  }
  wrong({answer:'0'},'换数复测',2);
  assert.notEqual(probe(t.id,0).question,probe(t.id,1).question);
  const ids=t.evidence.map(e=>e.id);
  for(let seed=0;seed<42;seed++){
    const task=solved(t,seed);
    const result=grade(t,task);
    assert(result.ok&&result.solo&&result.message);
    assert.deepEqual(shuffled(ids,seed).sort(),[...ids].sort());
    const reloaded=restoreRound(t,JSON.stringify({...task,passed:true}));
    assert(reloaded.passed&&reloaded.page===2);
    assert.deepEqual(grade(t,reloaded),result);
  }
  for(const history of [{},{hints:1},{hints:3},{misses:1},{hints:2,misses:4}]){
    const round={...d,...history};
    const result=grade(t,round);
    assert(result.ok);
    assert.equal(result.solo,!round.hints&&!round.misses);
    const report=handoff(t,round);
    for(const chunk of [t.source,t.url,t.scope,t.debrief,t.path,d.prediction,d.summary,result.message,
      t.run(baseline(t)).trace.split('\n')[0],t.run(d.config).trace.split('\n')[0],probe(t.id,0).question]){
      assert(report.includes(chunk),chunk);
    }
    assert(!handoff(t,{...round,summary:'\n# 标题\n\n# 仍应只是个人笔记'}).includes('\n# 标题'));
  }
  for(const bad of ['null','[','{}','false'])assert.deepEqual(restoreRound(t,bad),initial);
  const malformed=restoreRound(t,JSON.stringify({...d,passed:true,pins:['log','log','invalid'],
    config:{},runs:[null,{}],answer:'x',cause:'__proto__',hints:-2,misses:-1,seed:-100}));
  assert(!malformed.passed);
  assert.deepEqual(malformed.pins,['log']);
  assert.equal(malformed.cause,'');
  assert.deepEqual(malformed.config,baseline(t));
  assert.deepEqual(malformed.runs,[]);
}

// Record a real submission, not a page visit or a draft. Keep local day
// boundaries deterministic even if a CI check starts just before midnight.
const values=new Map();
globalThis.window={localStorage:{
  getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key),
}};
const RealDate=Date;
let offset=0;
globalThis.Date=class extends RealDate{
  constructor(...args){super(...(args.length?args:[2027,4,10+offset,12]));}
};
const course=describeProgress('000000'),world=describe('');
function state(){
  const saved=parseLearning(readLearning());
  const data=journal(saved,course,world);
  return {saved,data,path:challengeProgress(saved),plan:cultivation(data,saved,world,localDay())};
}
function submit(t,d){
  const {ok,solo,message,incomplete}=grade(t,d);
  assert(!incomplete);
  recordAttempt('case',t.id,ok,{message,solo,hints:d.hints});
  return state();
}
try{
  const clean=state();
  assert.equal(clean.path.path,jobs[0].path);
  for(const id of ['bad','constructor','__proto__','',null,1])recordAttempt('case',id,true,{solo:true});
  assert.deepEqual(state().saved,clean.saved);
  for(const t of jobs){
    const key='challenge.'+t.id,d=solved(t);
    assert(storeRound(t,d));
    assert.deepEqual(loadRound(t),d);
    assert(!state().path.started&&!values.has(learningKey));
    const miss=submit(t,{...d,answer:'0'});
    assert.equal(miss.plan.today.count,0);
    assert.equal(miss.path.next.id,t.id);
    assert.equal(miss.plan.next.path,t.path);
    assert.equal(miss.plan.goals[1].task.id,ticketById(t.id).lab);
    assert.equal(miss.plan.goals[2].task.topic,t.topic);
    assert(miss.plan.due[0].review.retry);
    assert(miss.plan.next.reason.includes(miss.saved.challenge[t.id].message));
    const retry=submit(t,{...d,misses:1,hints:2});
    assert.equal(retry.path.solo,0);
    assert.equal(retry.path.done,1);
    assert.equal(retry.path.repeat.id,jobs[0].id);
    assert.equal(retry.saved.challenge[t.id].hints,2);
    assert.equal(retry.plan.today.know,key);
    assert.equal(retry.plan.fixed[0].path,t.path);
    assert.equal(accuracy(retry.data.byGroup.challenge).rate,0);
    assert.deepEqual(retry.data.quiz,clean.data.quiz);
    assert.deepEqual(retry.saved.clock.reviews[key],{stage:0,due:localDay()+1});
    offset++;
    assert.equal(state().plan.due[0].path,t.path);
    const solo=submit(t,solved(t,1));
    assert.equal(solo.path.solo,1);
    assert.equal(solo.saved.challenge[t.id].first,false);
    assert.deepEqual(solo.saved.clock.reviews[key],{stage:1,due:localDay()+3});
    const again=submit(t,{...d,answer:'0'});
    assert.equal(again.path.solo,1);
    assert.equal(again.path.done,1);
    assert.equal(again.saved.challenge[t.id].proof,solo.saved.challenge[t.id].proof);
    assert.equal(again.path.next.id,t.id);
    resetLearning('journal');
    assert(!values.has(draftName(t.id)));
  }
  recordAttempt('station','design',true,'上一卷');
  const old=JSON.parse(readLearning());
  delete old.challenge;
  values.set(learningKey,JSON.stringify(old));
  assert(!state().path.started);
  for(const t of jobs){
    assert.equal(state().path.next.id,t.id);
    submit(t,solved(t));
    storeRound(t,{...solved(t),passed:true});
  }
  resetLearning('journey');
  resetLearning('world');
  const all=state();
  assert.equal(all.path.path,'/challenge/#review');
  assert.equal(all.path.solo,4);
  assert.equal(all.saved.engineer.design.proof,'上一卷');
  assert.equal(all.plan.today.know,'engineer.design');
  assert.equal(all.data.all.length,92);
  assert.equal(curriculum(all.saved,course,world).total,64);
  assert.equal(curriculum(all.saved,course,world).done,0);
  resetLearning('journal');
  assert(!values.size);
  window.localStorage.getItem=window.localStorage.setItem=()=>{throw new Error('storage denied');};
  assert.deepEqual(loadRound(jobs[0]),freshRound(jobs[0]));
  assert.equal(storeRound(jobs[0],solved(jobs[0])),false);
}finally{
  globalThis.Date=RealDate;
  delete globalThis.window;
}
console.log('OK 四案八境、分级提示、实验与修复判分、换数复测、交接单、草稿、旧档和跨日复习');
