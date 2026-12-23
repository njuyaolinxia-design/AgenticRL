import {resetLearning} from '../learning.js';
import {byId, regions, route, rank} from './regions.js';

// Retain the original storage key. In the first edition five realms ended
// after two moves. Keep the seal, but never grant credit for an unseen move.
export const storageKey = 'arl.world.v1';
const expanded = ['kiln','gate','lake','bamboo','peak'];
export const hasStar = (mask, round) => !!(mask & (1 << round));
export function describe(raw) {
  let saved;
  try { saved = JSON.parse(raw); } catch { /* Ignore a damaged save. */ }
  const scores = {}, stars = {}, relics = [], inherited = [];
  let solved = 0, perfect = 0;
  for (const r of regions) {
    const {id, moves} = r;
    const n = saved?.scores?.[id];
    const oldShort = expanded.includes(id) && saved?.edition == null;
    const limit = oldShort ? 2 : moves.length;
    const count = Number.isInteger(n) && n >= 0 && n <= limit ? n : 0;
    scores[id] = count;
    solved += count;
    const mask = saved?.stars?.[id];
    stars[id] = Number.isInteger(mask) && mask > 0 && mask < (1 << count) ? mask : 0;
    perfect += moves.filter((_,i)=>hasStar(stars[id],i)).length;
    if (count === moves.length) relics.push(id);
    else if (expanded.includes(id) && count >= 2 &&
       (oldShort || (Array.isArray(saved?.inherited) && saved.inherited.includes(id)))) {
      inherited.push(id);
      relics.push(id);
    }
  }
  const pending = id => scores[id] < byId(id).moves.length;
  const next = route.find(pending);
  const at = byId(saved?.at) && pending(saved.at) ? saved.at : next || 'peak';
  return {scores, stars, perfect, inherited, relics, solved, next, at, level: rank(relics.length)};
}

let memory = '';
let temporary = false;
const listeners = new Set();
export const serverSnapshot = () => '';
export const isTemporary = () => temporary;
export function snapshot() {
  if (!temporary) {
    try { memory = window.localStorage.getItem(storageKey) || ''; }
    catch { temporary = true; }
  }
  return memory;
}
const notify = () => listeners.forEach(fn => fn());
function onStorage(event) {
  if (event.key === null || event.key === storageKey) notify();
}
export function subscribe(listener) {
  if (!listeners.size) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener('storage', onStorage);
  };
}
function save(value) {
  memory = value;
  if (!temporary) {
    try {
      if (value) window.localStorage.setItem(storageKey, value);
      else window.localStorage.removeItem(storageKey);
    } catch { temporary = true; }
  }
  notify();
}
export function clearWorld() { resetLearning('world'); save(''); }

function persist({scores, stars, inherited}, at) {
  save(JSON.stringify({edition:2, scores, stars, inherited, at}));
}

export function visit(id) {
  const state = describe(snapshot());
  const r = byId(id);
  if (r && state.scores[id] < r.moves.length) persist(state,id);
}

// A clean hit can be earned later. Replays never lower scores or duplicate seals.
export function defeat(id, round, clean = false) {
  const state = describe(snapshot());
  const region = byId(id);
  const {scores, stars, relics, level} = state;
  if (!region || !Number.isInteger(round) || round < 0 ||
      round >= region.moves.length || round > scores[id]) return {repeat:true};
  const replay = round < scores[id];
  const earnStar = clean && !hasStar(stars[id],round);
  if (replay && !earnStar) return {repeat:true};
  if (earnStar) stars[id] |= 1 << round;
  if (!replay) scores[id]++;
  persist(state, replay ? state.at : id);
  if (replay) return {repeat:true};
  if (relics.includes(id)) return {inherited:true};
  const result = describe(memory);
  return {level: result.level === level ? null : result.level};
}
