import assert from 'node:assert/strict';
import {
  receipts, forged, finalScores, inspect, recheck, deviations, balance, signed,
} from './lake.js';

assert.deepEqual(receipts, [1,1,1,null]);
assert.deepEqual(forged, [1,1,1,0]);
for (let mask=0; mask<16; mask++) {
  const marked = [0,1,2,3].filter(i => (mask & 1<<i) !== 0);
  assert.equal(inspect(marked)[0], mask===8);
}
for (const paper of ['丁 04','丁 05',''])
  for (const version of ['v2','v3',''])
    assert.equal(recheck(paper,version)[0], paper==='丁 04' && version==='v2');

assert.deepEqual(finalScores, [1,0,1,1]);
assert.deepEqual(deviations(.75), [.25,-.75,.25,.25]);
assert.deepEqual(deviations(.75).map(signed), ['+0.25','−0.75','+0.25','+0.25']);
assert.equal(signed(0),'0');
for (const n of [0,.25,.5,.75,1]) {
  assert.equal(deviations(n).reduce((a,b)=>a+b,0),3-4*n);
  assert.equal(balance(n)[0], n===.75);
}
console.log('明镜湖通过 16 种选卷、判题版本和五档镜线平衡检查。');
