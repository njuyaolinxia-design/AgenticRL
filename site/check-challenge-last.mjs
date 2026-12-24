import assert from 'node:assert/strict';
import {cases} from './src/academy/challenge/last.js';

const [stream,restore]=cases;
const streamBase={gate:'all',engine:'seven',timeout:'six'};
const restoreBase={mode:'async',every:'three',resume:'auto'};
const enumerate=controls=>controls.reduce((rows,[key,,values])=>rows.flatMap(row=>
  values.map(([v])=>({...row,[key]:v}))),[{}]);

assert.deepEqual(cases.map(c=>c.id),['stream','restore']);
for(const [index,c] of cases.entries()){
  assert.equal(c.evidence.length,5);
  assert.equal(c.evidence.filter(e=>e.kind==='日志').length,2);
  assert.equal(c.evidence.filter(e=>e.kind==='源码').length,2);
  assert.deepEqual(c.required,['log','code']);
  assert.equal(new Set(c.evidence.map(e=>e.id)).size,c.evidence.length);
  for(const e of c.evidence){
    assert.equal(new URL(e.url).hostname,'github.com');
    if(e.kind==='源码')assert.match(e.url,/blob\/[a-f0-9]{40}\/verl\/.+\.py#L\d+-L\d+$/);
  }
  for(const [list,answer] of [[c.causes,c.cause],[c.fixes,c.fix],[c.checks,c.check]]){
    assert(list.length>=3);
    assert.equal(list.filter(([id])=>id===answer).length,1);
    assert(list.every(([id,title,why])=>id&&title&&why));
  }
  const options=enumerate(c.controls);
  assert.equal(options.length,12);
  assert.deepEqual(options[0],index?restoreBase:streamBase);
  assert.deepEqual(options.filter(c.accept),[index?{...restoreBase,mode:'sync'}:{...streamBase,gate:'leave'}]);
  for(const invalid of [null,{},[],{...options[0],[c.controls[1][0]]:'toString'}]){
    assert.equal(c.accept(invalid),false);
    assert.throws(()=>c.run(invalid),RangeError);
  }
  for(const input of options){
    const result=c.run(Object.freeze(input));
    assert.deepEqual(c.run({...input}),result);
    assert(result.trace);
    assert(result.metrics.every(([name,value])=>name&&typeof value==='string'));
    const stats=Object.fromEntries(result.metrics);
    if(c===stream){
      const admitted={all:8,thin:4,leave:7}[input.gate];
      const speed=Math.min(admitted,input.engine==='seven'?7:4);
      const ticks=Math.ceil(14/speed);
      const duration=admitted===8?(input.timeout==='six'?6:12):1+ticks;
      assert.equal(stats['暂停后用时'],duration+' 拍');
      assert.equal(stats['无暂停用时'],ticks+' 拍');
      assert.equal(stats['开始时空位'],(8-admitted)+' 个');
      assert.equal(stats['暂停后完成'],(admitted===8?0:14)+' / 14 份');
    }else{
      const steps={three:[3],one:[1,2,3],two:[2]}[input.every];
      const tracker=input.mode==='sync'?steps.at(-1):null;
      const restored=input.resume==='auto'?tracker:0;
      assert.equal(stats['存档次数'],steps.length+' 次');
      assert.equal(stats['索引步号'],tracker===null?'无':String(tracker));
      assert.equal(stats['下次执行'],'第 '+(1+restored)+' 步');
      assert.deepEqual([...result.trace.matchAll(/已写 global_step_(\d+)/g)].map(match=>Number(match[1])),steps);
    }
  }
}
console.log('OK 独立挑战 · 24 种异步入口与自动发现配置、单变量验收、源码锚点和异常输入');
