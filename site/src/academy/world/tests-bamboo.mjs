import assert from 'node:assert/strict';
import {ledger, locate, rebuild, dispatch, actions, orders} from './bamboo.js';

assert.equal(ledger.find(row=>row.id===17).receipt,'08');
assert.equal(ledger.find(row=>row.id===18).receipt,null);
for (const {id} of ledger) {
  assert.equal(locate(id,false)[0], id===17);
  assert.equal(locate(id,true)[0], false);
}
for (let mask=0; mask<8; mask++) {
  const selected = [0,1,2].filter(i => (mask & 1<<i) !== 0);
  assert.equal(rebuild(selected)[0], mask===5);
}
assert.deepEqual(orders.map(order=>order.id),[18,19,17]);
assert.equal(dispatch([])[0],false);
for (const a of actions)
  for (const b of actions)
    for (const c of actions)
      assert.equal(dispatch([a,b,c])[0], a==='隔离' && b==='重试' && c==='复用');
console.log('竹隐林通过回执查验、8 种沙箱清理选择和 27 种派单检查。');
