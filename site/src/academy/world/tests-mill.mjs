import assert from 'node:assert/strict';
import test from 'node:test';
import {batchAt, guesses, millFrames, millResult, patch} from './mill.js';

test('百工坊 · 预判、开闸共用同一份积压', () => {
  const opening = millFrames(0);
  assert.equal(opening.length, 11);
  assert.deepEqual(opening.map(frame => frame.pending), Array.from({length:11}, (_, i) => i * 4));
  assert.deepEqual(guesses.filter(n => millResult(0, n)[0]), [40]);
  assert.equal(millFrames(1)[0].pending, opening.at(-1).pending);
});

test('百工坊 · 13 个闸位逐秒守恒，放行最多新卷且清空积压的解唯一', () => {
  const cleared = [], wins = [];
  for (let rate = 0; rate <= 12; rate++) {
    const frames = millFrames(1, rate);
    assert.equal(frames.length, 21);
    for (const {tick, used, pending} of frames) {
      assert.equal(40 + rate * tick, used + pending);
      assert.equal(used, Math.min(8 * tick, 40 + tick * rate));
      assert.ok(pending >= 0);
    }
    if (frames.at(-1).pending === 0) cleared.push(rate);
    if (millResult(1, rate)[0]) wins.push(rate);
  }
  assert.deepEqual(wins, [Math.max(...cleared)]);
  assert.deepEqual(wins, [6]);
  assert.equal(millFrames(1, 6).find(f => !f.pending).tick, 20);
  assert.equal(millFrames(1, 8).at(-1).pending, 40);
});

test('百工坊 · 第 24 份补丁的生成、训练归属与实际队列一致', () => {
  const frames = millFrames(2);
  const generated = [], trained = [], wins = [];
  for (const {tick, pending, used} of frames.slice(1)) {
    const batch = batchAt(tick);
    assert.equal(batch.generatedTo, used + pending);
    assert.equal(batch.trainedFrom, frames[tick-1].used + 1);
    assert.equal(batch.trainedTo, used);
    if (batch.generatedFrom <= patch && patch <= batch.generatedTo) generated.push(tick);
    if (batch.trainedFrom <= patch && patch <= batch.trainedTo) trained.push(tick);
    if (millResult(2, tick)[0]) wins.push(tick);
  }
  assert.deepEqual(generated, [2]);
  assert.deepEqual(trained, [3]);
  assert.deepEqual(wins, trained);
});
