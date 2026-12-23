import assert from 'node:assert/strict';
import {
  allocate, allocateResult, budgetMiB, footprint, incoming, loadResult, pool, residents,
} from './kiln.js';

for (const tokens of [2048,2049]) {
  const expected = tokens===2048 ? 8 : 7;
  for (let count=1; count<=10; count++) {
    const {pages, unit, used, free, spareSlots} = footprint(tokens,count);
    assert.equal(pages,tokens===2048 ? 128 : 129);
    assert.equal(spareSlots,tokens===2048 ? 0 : 15);
    assert.equal(used,unit*count);
    assert.equal(used+free,budgetMiB);
    assert.equal(loadResult(tokens,count)[0],count===expected);
  }
}
assert.equal(footprint(2049,8).free,-16);
assert.equal(footprint(2049,7).free,242);
assert.equal(footprint(2048,8).free,0);

const names = (entries,bits)=>entries.filter((_,i)=>bits & (1<<i)).map(r=>r.name);
const wins = [];
for (let old=0; old<8; old++) {
  for (let next=0; next<8; next++) {
    const release = names(residents,old), accept = names(incoming,next);
    const {slots,capacity,free,invalid} = allocate(release,accept);
    const [ok,message] = allocateResult(release,accept);
    assert.ok(message.length);
    assert.equal(Boolean(invalid), release.some(name=>name!=='B'));
    assert.equal(capacity,2 + (old&1 ? 4:0) + (old&2 ? 3:0) + (old&4 ? 3:0));
    assert.equal(slots.length,12);
    assert.equal(slots.filter(name=>!name).length,Math.max(free,0));
    pool.forEach((name,i)=>{
      if (name && !release.includes(name)) assert.equal(slots[i],name);
    });
    if (ok) {
      for (const name of accept) {
        assert.equal(slots.filter(slot=>slot===name).length,incoming.find(r=>r.name===name).pages);
      }
      wins.push({release,accept});
    }
  }
}
assert.deepEqual(wins,[{release:['B'],accept:['D','E']}]);
console.log('赤炉山通过容量、末页碎片和 64 种回收接单组合检查。');
