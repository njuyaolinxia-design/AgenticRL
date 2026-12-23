import assert from 'node:assert/strict';
import {
  scrolls, firstSeals, requests, inspect, thunder, checkGroup, resolveWrite,
} from './tower.js';

const answers = [0, 1, 2, 3, 4];
for (let bits = 0; bits < 16; bits++) {
  const seals = scrolls.filter(id => bits & (1 << id));
  assert.equal(requests(seals), 4 - seals.length);
  assert.equal(requests(seals, {pinned:true}), 4);
  for (const pinned of [true, false])
    assert.equal(requests(seals, {pinned, finished:true}), 0);
  for (const n of answers)
    assert.equal(inspect(seals, n)[0], bits === 5 && n === 2);
}
assert.equal(requests([0, 0, 2, 99]), 2);
assert.equal(inspect([...firstSeals].reverse(), 2)[0], true);
assert.deepEqual(answers.filter(n => thunder(n)[0]), [4]);
for (const a of answers)
  for (const b of answers)
    assert.equal(checkGroup(a, b)[0], a === 1 && b === 0);
assert.deepEqual(['retry','reuse','wait'].filter(action => resolveWrite(action)[0]), ['reuse']);
console.log('归档塔通过：两版本 × 16 种印记 × 两种整组状态，四回合所有选项。');
