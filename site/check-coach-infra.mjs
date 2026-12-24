import assert from 'node:assert/strict';
import {infraGuide} from './src/academy/coach/infra.js';
import {roof,modelGB,kvMiB} from './src/academy/budget.js';

function run(id,state,pending){
  const step=infraGuide(id,state,Object.freeze(pending));
  assert.equal(step.wrong,false,'changing a free control is not an error');
  for(const key of ['key','seen','ask','clue','action','target','lesson']){
    assert.equal(typeof step[key],'string');
    assert(step[key].trim()&&!/undefined|NaN|Infinity/.test(step[key]),id+' '+key);
  }
  assert.match(step.key,/^[a-z]+$/);
  const {prompt,choices,correct,why}=step.check;
  assert(prompt&&why&&choices.length===3&&new Set(choices).size===3);
  assert(Number.isInteger(correct)&&choices[correct]);
  if(!pending.length)assert.equal(step.key,'done');
  return step;
}

// The ledger is decimal GB, but every cache row is measured in binary MiB.
// A change of request length affects both the limit and the shortcut labels.
function ledger(tokens,requests,training,pending,activations=6){
  const capacity=24;
  const model=modelGB(7,1,0);
  const requestMiB=kvMiB(1,tokens,8,16).total;
  const requestGB=requestMiB*2**20/1e9;
  const limit=Math.floor((capacity-model.weights-1)/requestGB);
  const total=training?model.total+activations:model.weights+1+requestGB*requests;
  return run('memory',{training,requests,tokens,activations,total,limit,requestMiB,capacity,fixed:model.total},pending);
}
for(const [tokens,limit] of [[1024,67],[2048,33],[4096,16]]){
  const initial=ledger(tokens,8,false,[1,0]);
  const edge=ledger(tokens,limit,false,[0,1]);
  assert.equal(initial.key,edge.key);
  assert.equal(initial.target,'[aria-label="试探显存边界"] button:nth-child(2)');
  assert(edge.action.includes('试 '+(limit+1)+' 条'));
  assert.match(edge.seen,/还剩/);
  const over=ledger(tokens,limit+1,false,[1]);
  assert.match(over.seen,/超出/);
  assert.equal(over.target,'[aria-label="选择工作"] button:nth-child(2)');
  const done=ledger(tokens,limit+1,true,[]);
  assert.match(done.seen,/118 GB/);
  assert.match(done.lesson,/112 GB/);
  assert(done.lesson.includes('最多同时答 '+limit+' 条'));
  assert.equal(done.check.correct,1);
  // Training first, then inference. No inference-only control while training.
  assert.equal(ledger(tokens,8,true,[0]).target,'[aria-label="选择工作"] button:nth-child(1)');
  assert.equal(ledger(tokens,8,false,[0]).key,edge.key);
  assert.match(ledger(tokens,limit+1,false,[]).seen,/超出/);
  // A new day's check may require recrossing the threshold.
  assert(ledger(tokens,limit+1,false,[0]).action.includes('试 '+limit+' 条'));
}
assert.match(ledger(2048,8,false,[0,1]).seen,/17\.15 GB/);
assert.match(ledger(2048,34,false,[1]).seen,/24\.13 GB/);
assert.match(ledger(2048,1,true,[0],1).seen,/113 GB/);

// Check strict inequality across every bandwidth position, including the
// sole value where even the right end of the first slider cannot pass.
const speed=(i,b,pending=[0])=>run('hardware',{i,b,speed:roof(i,b,320)},pending);
assert.match(speed(64,1600).seen,/102\.4 TFLOP/);
assert.match(speed(200,1600).seen,/相等/);
for(let b=800;b<=3200;b+=100){
  const below=speed(1,b);
  if(b===800){
    assert.match(below.target,/显存带宽/);
    assert.match(speed(400,b).action,/1600/);
    continue;
  }
  assert.match(below.target,/每字节/);
  const i=Number(below.action.match(/调到 (\d+)/)[1]);
  assert(i<=400&&i*b>320000&&(i-1)*b<=320000);
  assert.equal(speed(i-1,b).key,below.key);
  const done=speed(i,b,[]);
  assert.match(done.seen,/320 TFLOP/);
  assert.equal(done.check.correct,0);
  assert.equal(speed(i,b,[0]).key,'below');
}

const parallel=(n,p,stage,pending)=>run('parallel',{n,p,stage,x:modelGB(p,n,stage)},pending);
assert.match(parallel(8,7,3,[1,0]).target,/分片范围.+child\(1\)/);
assert.match(parallel(8,7,0,[1]).target,/分片范围.+child\(2\)/);
assert.equal(parallel(8,7,1,[0]).key,'copy');
assert.equal(parallel(8,7,2,[1]).key,'shard');
assert.equal(parallel(8,7,1,[1]).key,'copy');
assert.match(parallel(1,80,2,[0]).target,/参数量/);
assert.match(parallel(1,7,2,[0]).target,/并行组.+child\(4\)/);
assert.match(parallel(8,7,0,[1]).seen,/112 GB/);
const done=parallel(8,7,1,[]);
assert.match(done.seen,/38\.5 GB/);
assert.match(done.lesson,/84 降到 10\.5/);
assert.equal(done.check.choices[done.check.correct],modelGB(4,4,1).total+' GB');

function kv(n,t,h,pending){
  const block=16;
  return run('inference',{n,t,h,block,x:kvMiB(n,t,h,block)},pending);
}
assert.match(kv(8,2048,8,[0]).target,/比较分页边界.+child\(2\)/);
for(const t of [1,16,17,2047,2049,8192])assert.match(kv(1,t,8,[0]).target,/比较分页边界.+child\(1\)/);
for(const n of [1,8,64])for(const h of [8,32]){
  assert.match(kv(n,2048,h,[0]).seen,/128 页，末页还空 0 格/);
  const next=kv(n,2049,h,[]);
  assert.match(next.seen,/129 页，末页还空 15 格/);
  assert(next.lesson.includes('共占 '+n*h*15/64+' MiB'));
  assert.equal(next.check.correct,1);
}
console.log('OK 进阶带练 · 显存上限、推训切换、带宽分界、分片顺序、分页空位与四道迁移题');
