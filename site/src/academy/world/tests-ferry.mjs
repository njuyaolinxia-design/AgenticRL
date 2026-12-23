import assert from 'node:assert/strict';
import {examples} from './examples.js';
import {regions} from './regions.js';
import {checkLogbook, crossings, tags, testLog} from './ferry.js';

for (const {id,moves} of regions) {
  assert.equal(examples[id]?.length, moves.length, '每招一个例子 '+id);
  assert.ok(examples[id].every(text=>text.trim()));
}

for (const [i, safe] of ['向右绕行', '向左靠岸'].entries()) {
  const {choices} = crossings[i];
  assert.equal(choices.length, 3);
  assert.deepEqual(choices.filter(c => !c.miss).map(c => c.text), [safe]);
  assert.deepEqual(choices.find(c => c.text === safe).target, crossings[i+1].position);
  for (const choice of choices.filter(c => c.miss)) {
    assert.notDeepEqual(choice.target, crossings[i+1].position);
    assert.ok(choice.miss.length > 0);
  }
}
assert.equal(crossings[2].choices, undefined);
for (const a of tags)
  for (const b of tags)
    for (const c of tags) {
      const result = checkLogbook([a,b,c]);
      assert.equal(result.ok, a === '动作' && b === '奖励' && c === '观察');
      assert.ok(result.feedback);
      if (!result.ok) assert.equal(result.retry,[a,b,c].findIndex((x,i)=>x!==['动作','奖励','观察'][i]));
    }
assert.equal(checkLogbook([]).ok, false);
assert.deepEqual(testLog.filter(entry => entry.ok).map(entry => entry.text), ['测试返回 2 个错误']);
assert.ok(testLog.every(entry => entry.feedback));
console.log('问津渡通过两桨选路、27 种航簿组合和三条测试记录的检查。');
