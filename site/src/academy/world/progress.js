import {byId, regions, route, rank} from './regions.js';

// Only persist consecutive solved rounds. Seals and ranks are derived, so
// revisiting or replaying a battle can never grant a second reward.
export const storageKey = 'arl.world.v1';
export function describe(raw) {
  let saved;
  try { saved = JSON.parse(raw); } catch { /* Ignore a damaged save. */ }
  const scores = {}, relics = [];
  let solved = 0;
  for (const r of regions) {
    const n = saved?.scores?.[r.id];
    scores[r.id] = Number.isInteger(n) && n >= 0 && n <= r.moves.length ? n : 0;
    solved += scores[r.id];
    if (scores[r.id] === r.moves.length) relics.push(r.id);
  }
  const next = route.find(id => !relics.includes(id));
  const at = byId(saved?.at) && !relics.includes(saved.at) ? saved.at : next || 'peak';
  return {scores, relics, solved, next, at, level: rank(relics.length)};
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
export function clearWorld() { save(''); }

export function visit(id) {
  const {scores, relics} = describe(snapshot());
  if (byId(id) && !relics.includes(id)) save(JSON.stringify({scores, at:id}));
}

export function defeat(id, round) {
  const {scores, level, relics} = describe(snapshot());
  const region = byId(id);
  if (!region || round !== scores[id] || relics.includes(id)) return {repeat:true};
  scores[id]++;
  save(JSON.stringify({scores, at:id}));
  const result = describe(memory);
  return {level: result.level === level ? null : result.level};
}
