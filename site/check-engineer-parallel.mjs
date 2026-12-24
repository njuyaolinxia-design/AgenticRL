import assert from 'node:assert/strict';
import {initialWork,baseline,distribute,gradeDistribution,pipeline,schedules,gradePipeline} from './src/academy/engineer/parallel.js';

assert.deepEqual(baseline,{sent:120,sync:4,loads:[15,11,7,3],wait:[0,4,8,12],last:15,elapsed:19});
assert.equal(distribute(initialWork,60).elapsed,17);
assert.throws(()=>distribute([1,2,3,4,5,6,7,7],30));
assert.throws(()=>distribute(initialWork,0));
const split=[8,1,6,3,4,5,2,7];
assert.equal(distribute(split,30).elapsed,13);
assert.equal(gradeDistribution(split,30,'１７')[0],true);
assert.equal(gradeDistribution([...split].reverse(),30,17)[0],true);
for(const args of [[initialWork,30,17],[split,60,17],[split,30,'13'],[split,30,'17.1'],[split,30,'']])
  assert.equal(gradeDistribution(...args)[0],false);
for(const work of [initialWork,split,[8,5,2,3,4,6,1,7]]){
  const {loads,last,wait}=distribute(work,30);
  assert.equal(loads.reduce((a,b)=>a+b),36);
  assert.ok(loads.every((n,i)=>n+wait[i]===last));
}
assert.throws(()=>pipeline(0));
assert.deepEqual(schedules.map(p=>[p.limit,p.elapsed,p.used,p.discarded]),
  [[1,18,6,0],[2,13,6,0],[4,9,4,2]]);
assert.deepEqual(schedules[2].groups.filter(g=>!g.used).map(g=>g.id),[3,5]);
assert.deepEqual(schedules[2].groups[2],{id:3,version:7,start:2,ready:3,check:5,current:9,lag:2,used:false});
for(const {groups,used,elapsed,limit,throughput} of schedules){
  assert.equal(throughput,used/elapsed);
  // Replay independently. Publishing happens before both checkout and dispatch.
  const version=t=>7+groups.filter(g=>g.used&&g.end<=t).length;
  for(const g of groups){
    assert.equal(g.version,version(g.start));
    assert.equal(g.current,version(g.check));
    assert.ok(g.check>=g.ready);
    assert.equal(g.used,g.current-g.version<=1);
  }
  for(let t=0;t<elapsed;t++){
    const pending=groups.filter(g=>g.start<=t&&t<(g.end??g.check));
    assert.ok(pending.length<=limit);
    assert.ok(pending.filter(g=>t<g.ready).length<=1);
    assert.ok(pending.filter(g=>g.used&&g.check<=t).length<=1);
  }
}
assert.equal(gradePipeline(2,'４','discard')[0],true);
for(const args of [[1,4,'discard'],[4,4,'discard'],[2,6,'discard'],[2,4,'accept'],[2,'',''],[2,4,'']])
  assert.equal(gradePipeline(...args)[0],false);
console.log('OK 四卡分配与通信对照、逐秒异步流水、版本发布顺序、有效吞吐和验收');
