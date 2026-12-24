import assert from 'node:assert/strict';
import {
  assess,briefs,design,designReport,layouts,leads,restoreDraft,starter,storageKey,
} from './src/academy/engineer/design.js';
import {draftKey} from './src/academy/engineer/route.js';

const answer={save:'2',first:'17',queue:'retire'};
const example={brief:'fast',layout:'local',micro:2,lead:1};
assert.equal(storageKey,draftKey);
for(const raw of [null,'not json','{}','null',...[{micro:3},{lead:4},{brief:['fast']},{brief:'toString'},{layout:'__proto__'}]
  .map(patch=>JSON.stringify({...example,...patch}))]){
  assert.deepEqual(restoreDraft(raw),starter);
}
assert.deepEqual(restoreDraft(JSON.stringify({...example,note:'private'})),example);
assert.throws(()=>design({...starter,lead:-1}),RangeError);
assert.equal(design(starter).memory,30);
assert.match(assess(starter,answer).summary,/超出 6 GB/);
assert.equal(design({...example,lead:0}).seconds,104);
assert.equal(design({...example,lead:0}).lag,0);
assert.deepEqual(design(example).rows.map(r=>[r.start,r.ready,r.version,r.train,r.end]),[
  [0,8,0,8,16],[8,16,0,16,24],[16,32,1,32,40],[32,40,2,40,48],[40,48,3,48,56],[48,56,4,56,64],
]);
const slower={...example,layout:'split'};
assert.equal(design(slower).seconds,84);
assert.equal(design({...slower,lead:2}).seconds,80);
assert.match(assess({...slower,lead:2},answer).summary,/第 3 批落后 2 版/);
assert.equal(assess(example,answer).elapsed,93);
assert.equal(assess({...example,lead:0,brief:'fresh'},answer).elapsed,133);
assert.equal(assess(example,{...answer,first:'１７'}).ok,true);
for(const [patch,re] of [[null,/模拟/],[{save:'3'},/未提交/],[{save:'1'},/超过要求/],[{first:'16'},/重复/],
  [{first:'25'},/漏题/],[{first:'1e1'},/题号/],[{first:'0'},/题号/],[{queue:'merge'},/旧任务/]]){
  const drill=patch?{...answer,...patch}:null;
  const result=assess(example,drill);
  assert.equal(result.ok,false);
  assert.match(result.summary,re);
  assert.throws(()=>designReport(example,drill),re);
}

function checkSchedule(rows,trainSeconds,lead,startVersion=0){
  let lastTrain=0,lastReady=0;
  for(const [i,r] of rows.entries()){
    assert.equal(r.id,startVersion+i+1);
    assert.equal(r.ready-r.start,r.id===3?16:8);
    assert.equal(r.train,Math.max(lastTrain,r.ready));
    assert.equal(r.end-r.train,trainSeconds);
    assert.ok(r.start>=lastReady);
    assert.ok(r.lag<=lead&&r.lag>=0);
    assert.equal(r.version,startVersion+rows.filter(x=>x.end<=r.start).length);
    if(i>lead)assert.ok(r.start>=rows[i-lead-1].end);
    lastTrain=r.end;
    lastReady=r.ready;
  }
}
let passed=0;
for(const brief of Object.keys(briefs))for(const layout of Object.keys(layouts))
  for(const micro of [1,2,4])for(const lead of leads.keys()){
    const config={brief,layout,micro,lead};
    const plan=design(config);
    const result=assess(config,answer);
    assert.equal(plan.rounds*micro*4,16);
    assert.ok(result.summary.length<=85&&!/[\r\n]/.test(result.summary));
    if(plan.memory>24){
      assert.equal(plan.rows.length,0);
      assert.equal(result.ok,false);
      continue;
    }
    checkSchedule(plan.rows,plan.trainSeconds,lead);
    assert.equal(result.ok,plan.seconds<=plan.target.seconds&&plan.lag<=plan.target.lag);
    if(!result.ok)continue;
    passed++;
    assert.equal(result.replay.length,4);
    checkSchedule(result.replay,plan.trainSeconds,lead,2);
    assert.ok(result.replay.every(r=>r.lag<=plan.target.lag));
    assert.equal(result.elapsed,plan.rows[2].end+5+result.replay.at(-1).end);
    const report=designReport(config,answer,'我的说明\n# 备注\n\ud83d');
    assert.doesNotThrow(()=>encodeURIComponent(report));
    assert.ok(report.includes('    # 备注')&&report.includes('合计 '+result.elapsed+' 秒'));
    assert.ok(report.includes(layouts[layout])&&report.includes(leads[lead]));
  }
assert.equal(passed,5);
console.log('OK 架构设计 · 36 种配置、5 种可行解、版本边界、中断恢复与独立设计书');
