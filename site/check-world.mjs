// Run directly with Node. No browser, network or generated site required.
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {domains} from './src/academy/domains.js';
import {lessons} from './src/academy/lessons.js';
import {systems} from './src/academy/systems.js';
import {advanced} from './src/academy/tracks.js';
import {regions, route, byId, rank, oldRank, nextRank, totalMoves, clues, supports} from './src/academy/world/regions.js';
import * as store from './src/academy/world/progress.js';
import './src/academy/world/tests-navigation.mjs';
import './src/academy/world/tests-ferry.mjs';
import './src/academy/world/tests-mill.mjs';
import './src/academy/world/tests-tower.mjs';
import './src/academy/world/tests-kiln.mjs';
import './src/academy/world/tests-gate.mjs';
import './src/academy/world/tests-lake.mjs';
import './src/academy/world/tests-bamboo.mjs';
import './src/academy/world/tests-peak.mjs';

const ids = list => list.map(item => item.id);
const frameworks = readdirSync(new URL('./docs/frameworks/', import.meta.url), {withFileTypes:true})
  .filter(entry => entry.isDirectory()).map(entry => entry.name);
assert.equal(regions.length, 8);
assert.equal(totalMoves, 26);
assert.equal(route.length, regions.length);
assert.deepEqual(new Set(route), new Set(ids(regions)));
assert.deepEqual(route, ['ferry','mill','kiln','gate','lake','bamboo','tower','peak']);
assert.equal(new Set(regions.map(r => r.reward)).size, regions.length);
for (const [key, expected] of Object.entries({
  modules: ids(domains.flatMap(d => d.modules)), journey: ids(lessons),
  systems: ids(systems), chapters: advanced.map(c => c[0]), frameworks,
})) {
  assert.deepEqual(new Set(regions.flatMap(r => r[key])), new Set(expected), 'Coverage of ' + key);
  for (const r of regions) assert.equal(r[key].length, new Set(r[key]).size, r.id + ' repeats ' + key);
}

// Pin round counts to the actual encounters. Every seal should help another
// region, including the last seal on a replay of the first crossing.
const moveCounts = {ferry:3, mill:3, tower:4, kiln:3, gate:3, lake:3, bamboo:3, peak:4};
const expanded = ['kiln','gate','lake','bamboo','peak'];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
for (const catalog of [moveCounts, clues, supports]) {
  assert.deepEqual(new Set(Object.keys(catalog)), new Set(route));
}
assert.deepEqual(new Set(Object.values(supports).flat()), new Set(route));
for (const r of regions) {
  const {id, moves} = r;
  assert.equal(byId(id), r);
  assert.equal(r.pos.length, 2);
  assert.ok(r.pos.every(n => n > 0 && n < 100));
  assert.match(r.link[1], /^\/(?!\/)/);
  assert.ok([r.place, r.spirit, r.story, r.title, r.tool, r.power, r.reward, r.skill, r.link[0], ...moves, ...clues[id]].every(nonempty));
  assert.equal(moves.length, moveCounts[id], id);
  assert.equal(new Set(moves).size, moves.length, id+' repeats a round name');
  assert.equal(clues[id].length, moves.length, id+' needs one hint per round');
  assert.equal(new Set(supports[id]).size, supports[id].length);
  assert.ok(!supports[id].includes(id), id+' cannot be its own supporting seal');
  const previous = route.at(route.indexOf(id)-1);
  assert.ok(supports[id].includes(previous), previous+' should help in '+id);
}

// Only consecutive wins count. Neither forged ranks nor damaged saves should
// grant rewards, and a damaged entry must not erase its healthy neighbours.
const {describe, storageKey, hasStar} = store;
assert.equal(storageKey, 'arl.world.v1');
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

// Edition 1 ended five regions at two rounds. Equal scores saved by the new
// edition are unfinished attempts, not evidence of previously earned seals.
const oldScores = {ferry:3, mill:3, tower:4, kiln:2, gate:2, lake:2, bamboo:2, peak:2};
const oldSave = JSON.stringify({scores:oldScores, at:'peak'});
const old = describe(oldSave);
assert.equal(old.solved, 20);
assert.equal(old.perfect, 0);
assert.deepEqual(old.scores, oldScores);
assert.deepEqual(old.inherited, expanded);
assert.deepEqual(new Set(old.relics), new Set(route));
assert.equal(old.level, '问道');
assert.equal(old.next, 'kiln');
assert.equal(old.at, 'peak');
const modern = describe(JSON.stringify({edition:2, scores:oldScores}));
assert.equal(modern.solved, 20);
assert.deepEqual(modern.inherited, []);
assert.deepEqual(modern.relics, ['ferry','mill','tower']);
assert.equal(modern.level, '结丹');
for (const id of expanded) {
  const partial = describe(JSON.stringify({scores:{[id]:1},at:id}));
  assert.equal(partial.at,id);
  assert.equal(partial.scores[id],1);
  assert.deepEqual(partial.relics,[]);
}
for (const invalid of [-1,1.5,'2',4,8,{},true]) {
  const state = describe(JSON.stringify({edition:2, scores:{lake:2,peak:4}, stars:{lake:invalid,peak:9}}));
  assert.equal(state.stars.lake,0);
  assert.equal(state.perfect,2);
  assert.equal(state.stars.peak,9);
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
const levels = ['凡人','炼气','筑基','结丹','元婴','化神','返虚','问道','大师'];
const legacyLevels = ['凡人','炼气','筑基','结丹','结丹','元婴','元婴','化神','问道'];
for(const [n,level] of legacyLevels.entries()){
  const scores=Object.fromEntries(route.slice(0,n).map(id=>[id,byId(id).moves.length]));
  const prior=describe(JSON.stringify({edition:2,scores}));
  assert.equal(prior.level,level);
  assert.equal(oldRank(n),level);
  assert.deepEqual(prior.passed,[]);
  assert.equal(nextRank(0,prior.floor).name,levels[prior.floor+1]);
}
try {
  Object.defineProperty(globalThis, 'window', {value:tab, configurable:true});
  assert.deepEqual(current(), blank);
  const updates = [];
  const unsubscribe = store.subscribe(() => updates.push(current()));
  store.visit('bad');
  for (const [id, round] of [['bad', 0], ['ferry', 1], ['ferry', -1], ['ferry', '0']]) {
    assert.deepEqual(store.defeat(id, round, true), {repeat:true});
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
      assert.equal(store.finishTrial(id,3),null,'cannot sit a locked exam');
      assert.deepEqual(store.defeat(id, round), {level:null});
      const after = current();
      assert.equal(after.solved, ++total);
      assert.equal(after.perfect, 0);
      assert.deepEqual(after.inherited, []);
      assert.equal(JSON.parse(entries.get(storageKey)).edition, 3);
      assert.equal(after.level, before.level);
      assert.equal(after.level, levels[i]);
      assert.equal(after.next, route[completed]);
      assert.equal(after.at, after.next || 'peak');
      assert.deepEqual(new Set(after.relics), new Set(route.slice(0, completed)));
      const count = updates.length;
      assert.deepEqual(store.defeat(id, round), {repeat:true});
      assert.equal(updates.length, count);
      assert.deepEqual(current(), after);
    }
    for(const bad of [4,-1,2.5,'3',false])assert.equal(store.finishTrial(id,bad),null);
    assert.deepEqual(store.finishTrial(id,2),{first:false,passed:false,previous:levels[i],level:levels[i]});
    assert.deepEqual(current().trials[id],{attempts:1,best:2});
    assert.deepEqual(store.finishTrial(id,3),{first:true,passed:true,previous:levels[i],level:levels[i+1]});
    assert.equal(current().level,rank(i+1));
    assert.equal(current().passed.length,i+1);
    assert.equal(store.finishTrial(id,3).first,false);
    assert.equal(store.finishTrial(id,0).level,levels[i+1]);
    assert.deepEqual(current().trials[id],{attempts:4,best:3});
    assert.deepEqual(new Set(current().passed),new Set(route.slice(0,i+1)));
  }
  assert.equal(current().level,'大师');
  assert.equal(total, totalMoves);

  // Revisit each round in reverse. A first clean replay adds only the missing
  // star, never a duplicate seal. Subsequent attempts cannot undo that star.
  let perfect = 0;
  for (const id of route) {
    for (let round=moveCounts[id]-1; round>=0; round--) {
      const before = current();
      assert.equal(hasStar(before.stars[id], round),false);
      assert.deepEqual(store.defeat(id, round, true), {repeat:true});
      const after = current();
      assert.equal(after.perfect, ++perfect);
      assert.equal(hasStar(after.stars[id], round),true);
      assert.deepEqual(after.scores,before.scores);
      assert.deepEqual(after.relics,before.relics);
      assert.equal(after.level,before.level);
      assert.equal(after.at,before.at);
      const count = updates.length;
      assert.deepEqual(store.defeat(id, round, true), {repeat:true});
      assert.deepEqual(store.defeat(id, round, false), {repeat:true});
      assert.deepEqual(current(), after);
      assert.equal(updates.length, count);
    }
  }
  assert.equal(perfect,totalMoves);
  store.clearWorld();

  // Loading an old save, moving the bookmark and replaying an early round
  // must keep every old seal. Six fresh rounds remain, including two on Peak.
  entries.set(storageKey,oldSave);
  store.visit('lake');
  assert.equal(current().at,'lake');
  assert.deepEqual(current().inherited,expanded);
  assert.equal(store.finishTrial('lake',3),null);
  assert.equal(store.finishTrial('ferry',3).level,'问道');
  assert.equal(current().passed.length,1);
  assert.deepEqual(store.defeat('ferry',1,true),{repeat:true});
  assert.equal(current().at,'lake');
  assert.equal(current().perfect,1);
  const fresh = [['kiln',2],['gate',2],['lake',2],['bamboo',2],['peak',2],['peak',3]];
  for (const [i,[id,round]] of fresh.entries()) {
    assert.equal(current().next,id);
    assert.deepEqual(store.defeat(id,round,true),{inherited:true});
    const after = current();
    assert.equal(after.solved,21+i);
    assert.equal(after.perfect,2+i);
    assert.equal(after.level,old.level);
    assert.deepEqual(after.relics,old.relics);
    assert.deepEqual(after.inherited,expanded.filter(name=>after.scores[name]<moveCounts[name]));
    assert.deepEqual(store.defeat(id,round,true),{repeat:true});
    assert.deepEqual(current(),after);
  }
  assert.equal(current().next,undefined);
  assert.deepEqual(current().inherited,[]);
  store.clearWorld();
  assert.deepEqual(entries, legacy);
  assert.deepEqual(updates.at(-1), blank);

  // Simulate another tab writing, then clearing, the storage area.
  const count = updates.length;
  change('arl.academy.v1');
  assert.equal(updates.length, count);
  entries.set(storageKey, JSON.stringify({edition:2,scores:{ferry:2},stars:{ferry:1},at:'ferry'}));
  change(storageKey);
  assert.equal(updates.at(-1).solved, 2);
  assert.equal(updates.at(-1).perfect, 1);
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
    local.defeat('lake', 0, true);
    local.defeat('lake', 1);
    const temporary = describe(local.snapshot());
    assert.equal(temporary.at, 'lake');
    assert.equal(temporary.perfect, 1);
    assert.deepEqual(temporary.relics, []);
    entries.delete(storageKey);
    assert.deepEqual(entries, legacy);
  }
} finally {
  if (prior) Object.defineProperty(globalThis, 'window', prior);
  else delete globalThis.window;
}
console.log('八境通过课程映射、26 招判定、法宝联动、旧印补练、一击破招与重玩、存档隔离、跨页同步和存储故障检查。');
