// Run directly with Node. No browser, network or generated site required.
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {domains} from './src/academy/domains.js';
import {lessons} from './src/academy/lessons.js';
import {systems} from './src/academy/systems.js';
import {advanced} from './src/academy/tracks.js';
import {regions, route, byId, rank, totalMoves, clues, forecast, evaluate} from './src/academy/world/regions.js';
import * as store from './src/academy/world/progress.js';
import './src/academy/world/tests-ferry.mjs';
import './src/academy/world/tests-mill.mjs';
import './src/academy/world/tests-tower.mjs';

const ids = list => list.map(item => item.id);
const frameworks = readdirSync(new URL('./docs/frameworks/', import.meta.url), {withFileTypes:true})
  .filter(entry => entry.isDirectory()).map(entry => entry.name);
assert.equal(regions.length, 8);
assert.equal(totalMoves, 20);
assert.equal(new Set(route).size, regions.length);
assert.deepEqual(new Set(route), new Set(ids(regions)));
assert.deepEqual(route.slice(0, 3), ['ferry', 'mill', 'tower']);
assert.equal(new Set(regions.map(r => r.reward)).size, regions.length);
for (const [key, expected] of Object.entries({
  modules: ids(domains.flatMap(d => d.modules)), journey: ids(lessons),
  systems: ids(systems), chapters: advanced.map(c => c[0]), frameworks,
})) {
  assert.deepEqual(new Set(regions.flatMap(r => r[key])), new Set(expected), 'Coverage of ' + key);
  for (const r of regions) assert.equal(r[key].length, new Set(r[key]).size, r.id + ' repeats ' + key);
}

// Pin the expected decisions independently of the answer indices.
const solutions = {
  kiln: [Math.floor(2048 / (128 * 2)), Math.floor(2048 / (129 * 2))],
  gate: ['排队等待', '隔离并核对回执'],
  lake: ['0 分', '重评原卷，再算整组'],
  bamboo: ['按竹 17 查原账', '外部结果仍未知'],
  peak: [100/20 > (120-48)/16 ? '旧版' : '新版', '固定负载，多次对照并附回滚方式'],
};
const customMoves = {ferry:3, mill:3, tower:4};
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
for (const r of regions) {
  assert.equal(byId(r.id), r);
  assert.equal(r.pos.length, 2);
  assert.ok(r.pos.every(n => n > 0 && n < 100));
  assert.match(r.link[1], /^\/(?!\/)/);
  assert.ok([r.place, r.spirit, r.story, r.title, r.tool, r.power, r.reward, r.skill, r.link[0], ...r.moves, ...clues[r.id]].every(nonempty));
  assert.equal(clues[r.id].length, r.moves.length);
  if (customMoves[r.id]) {
    assert.equal(r.moves.length, customMoves[r.id]);
    continue;
  }
  assert.equal(r.fights.length, r.moves.length);
  assert.equal(r.fights.length, solutions[r.id].length);
  for (const [i, task] of r.fights.entries()) {
    const {min = 0, max = task.options.length - 1} = task;
    assert.ok(nonempty(task.q));
    if (task.sim) assert.ok(task.initial >= min && task.initial <= max);
    const correct = [];
    for (let value = min; value <= max; value++) {
      const {ok, feedback} = evaluate(task, value);
      assert.ok(nonempty(feedback));
      if (ok) correct.push(task.sim ? value : task.options[value]);
      if (task.sim) {
        const used = task.pages * 2 * value;
        assert.deepEqual(forecast(task, value), [used+' / 2048 MiB',
          (used > 2048 ? '超出 ' : '剩余 ') + Math.abs(2048-used)+' MiB', used / 2048]);
      }
    }
    assert.deepEqual(correct, [solutions[r.id][i]], task.q);
    for (const invalid of [min-1, max+1, NaN, 1.5, String(task.answer), null]) {
      assert.throws(() => evaluate(task, invalid), RangeError);
    }
  }
}

// Only consecutive wins count. Neither forged ranks nor damaged saves should
// grant rewards, and a damaged entry must not erase its healthy neighbours.
const {describe, storageKey} = store;
const blank = describe(store.serverSnapshot());
assert.equal(blank.solved, 0);
assert.equal(blank.at, 'ferry');
for (const raw of ['{', 'null', '[]', '{"at":"bogus","relics":["peak"],"level":"问道"}']) {
  assert.deepEqual(describe(raw), blank);
}
for (const invalid of [1.5, -1, 4, '3', true, null, []]) {
  const state = describe(JSON.stringify({scores:{ferry:invalid, mill:3, fake:8}, at:'mill'}));
  assert.equal(state.solved, 3);
  assert.deepEqual(state.relics, ['mill']);
  assert.equal(state.at, 'ferry');
}

const legacy = new Map([['arl.academy.v1', '201020'], ['arl.academy.berth.v1', '2010203']]);
const entries = new Map(legacy);
const storage = {
  getItem: key => entries.get(key) ?? null,
  setItem: (key, value) => entries.set(key, String(value)),
  removeItem: key => entries.delete(key),
};
const tab = new EventTarget();
tab.localStorage = storage;
const prior = Object.getOwnPropertyDescriptor(globalThis, 'window');
const change = key => tab.dispatchEvent(Object.assign(new Event('storage'), {key}));
const current = () => describe(store.snapshot());
const levels = ['凡人','炼气','筑基','结丹','结丹','元婴','元婴','化神','问道'];
try {
  Object.defineProperty(globalThis, 'window', {value:tab, configurable:true});
  assert.deepEqual(current(), blank);
  const updates = [];
  const unsubscribe = store.subscribe(() => updates.push(current()));
  store.visit('bad');
  for (const [id, round] of [['bad', 0], ['ferry', 1], ['ferry', -1], ['ferry', '0']]) {
    assert.deepEqual(store.defeat(id, round), {repeat:true});
  }
  assert.equal(updates.length, 0);
  store.visit('tower');
  assert.equal(updates.at(-1).at, 'tower');
  assert.equal(current().next, 'ferry');
  let total = 0;
  for (const [i, id] of route.entries()) {
    for (const round of byId(id).moves.keys()) {
      const before = current();
      const completed = i + Number(round + 1 === byId(id).moves.length);
      const level = levels[completed];
      assert.deepEqual(store.defeat(id, round), {level:level === before.level ? null : level});
      const after = current();
      assert.equal(after.solved, ++total);
      assert.equal(after.level, rank(completed));
      assert.equal(after.level, level);
      assert.equal(after.next, route[completed]);
      assert.equal(after.at, after.next || 'peak');
      assert.deepEqual(new Set(after.relics), new Set(route.slice(0, completed)));
      const count = updates.length;
      assert.deepEqual(store.defeat(id, round), {repeat:true});
      assert.equal(updates.length, count);
      assert.deepEqual(current(), after);
    }
  }
  assert.equal(total, totalMoves);
  store.clearWorld();
  assert.deepEqual(entries, legacy);
  assert.deepEqual(updates.at(-1), blank);

  // Simulate another tab writing, then clearing, the storage area.
  const count = updates.length;
  change('arl.academy.v1');
  assert.equal(updates.length, count);
  entries.set(storageKey, JSON.stringify({scores:{ferry:2}, at:'ferry'}));
  change(storageKey);
  assert.equal(updates.at(-1).solved, 2);
  assert.deepEqual(store.defeat('ferry', 0), {repeat:true});
  entries.delete(storageKey);
  change(null);
  assert.deepEqual(updates.at(-1), blank);
  unsubscribe();
  change(storageKey);
  assert.equal(updates.length, count + 2);

  // Storage access can fail at any operation. Each failure must be exercised
  // with a fresh module because fallback to in-memory saves is sticky.
  for (const op of ['getItem', 'setItem', 'removeItem']) {
    const local = await import('./src/academy/world/progress.js?' + op);
    tab.localStorage = {...storage, [op]() { throw new Error('denied'); }};
    local.defeat('ferry', 0);
    assert.equal(describe(local.snapshot()).solved, 1);
    local.clearWorld();
    assert.ok(local.isTemporary());
    assert.deepEqual(describe(local.snapshot()), blank);
    local.defeat('mill', 0);
    assert.equal(describe(local.snapshot()).at, 'mill');
    entries.delete(storageKey);
    assert.deepEqual(entries, legacy);
  }
} finally {
  if (prior) Object.defineProperty(globalThis, 'window', prior);
  else delete globalThis.window;
}
console.log('八境通过课程映射、20 招判定、升级与重玩、存档隔离、跨页同步和存储故障检查。');
