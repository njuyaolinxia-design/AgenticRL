import assert from 'node:assert/strict';
import {age, auditResult, batchResult, currentVersion, opening, parcels, releaseResult, stamps} from './gate.js';

assert.equal(opening,5);
for (let t=3; t<=7; t++) assert.equal(releaseResult(t)[0], t===5);

const decisions = [undefined,...stamps];
const wins = [];
for (const a of decisions) {
  for (const b of decisions) {
    for (const c of decisions) {
      const [ok,message] = auditResult({'云 17':a,'云 18':b,'云 19':c});
      assert.ok(message.length);
      if (ok) wins.push([a,b,c]);
    }
  }
}
assert.deepEqual(wins,[['隔离','收下','待查']]);

const accepted = [];
for (const tick of [5,6,7]) {
  assert.equal(currentVersion(tick),tick+3);
  assert.deepEqual(parcels.map(p=>age(p,tick)),{
    5:[0,null,null], 6:[1,0,2], 7:[2,1,3],
  }[tick]);
  for (let bits=0; bits<8; bits++) {
    const batch = parcels.filter((_,i)=>bits & (1<<i)).map(r=>r.id);
    const [ok,message] = batchResult(tick,batch);
    assert.ok(message.length);
    if (ok) accepted.push([tick,batch]);
  }
}
assert.deepEqual(accepted,[[6,['青','白']]]);
assert.equal(batchResult(6,['白','青'])[0],true);
console.log('云枢关通过开关时序、64 种回执分流及 24 种取卷方案检查。');
