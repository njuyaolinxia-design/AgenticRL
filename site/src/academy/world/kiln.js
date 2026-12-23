// Only the KV cache is budgeted. Each request has its own pages, with
// no prefix sharing, offload, or reserved growth beyond the stated length.
export const budgetMiB = 2048;
export const pageMiB = 2;
export const pageSize = 16;

export function footprint(tokens, count) {
  const pages = Math.ceil(tokens / pageSize);
  const unit = pages * pageMiB;
  const used = unit * count;
  return {pages, unit, used, free:budgetMiB-used, spareSlots:pages*pageSize-tokens};
}

export function loadResult(tokens, count) {
  const {unit, free} = footprint(tokens, count);
  if (free < 0) return [false, `超出 ${-free} MiB。每条要独占 ${unit} MiB，少放一条，看看炉底还剩多少空间。`];
  if (free >= unit) return [false, `还空着 ${free} MiB，足够再放一条。试着把炉子装得更满。`];
  if (tokens === 2048) return [true, '每条占 128 页，即 256 MiB。8 条刚好装满 2048 MiB。能同时存下几条，还不能说明每秒能生成多少词元。'];
  return [true, '第 2049 个词元独占新页。每条要 258 MiB，7 条共 1806 MiB。剩下的 242 MiB 装不下第 8 条。'];
}

// Numbered physical pages in a separate miniature pool. Pages for one
// request need not be adjacent. Only completed requests may be evicted.
export const pool = ['甲','乙','丙','','甲','丙','乙','甲','','丙','乙','甲'];
export const residents = ['甲','乙','丙'].map(name => ({
  name, done:name === '乙', pages:pool.filter(slot=>slot===name).length,
}));
export const incoming = [
  {name:'丁', pages:3}, {name:'戊', pages:2}, {name:'己', pages:4},
];

export function allocate(release, accept) {
  const invalid = residents.find(r=>!r.done && release.includes(r.name));
  const requests = incoming.filter(r=>accept.includes(r.name));
  const available = pool.map(slot=>release.includes(slot) ? '' : slot);
  const capacity = available.filter(slot=>!slot).length;
  const queue = requests.flatMap(r=>Array(r.pages).fill(r.name));
  const free = capacity - queue.length;
  const slots = available.map(slot=>slot || queue.shift() || '');
  return {invalid, requests, slots, capacity, free};
}

export function allocateResult(release, accept) {
  const {invalid, requests, capacity, free} = allocate(release, accept);
  if (invalid) return [false, `${invalid.name}还在生成。误收它的缓存会丢失上下文，请撤掉这项回收计划。模拟尚未执行。`];
  if (capacity === 2) return [false, '只有原来的 2 个空页。先把已结束那一单的页还给小炉，就能装下更多新单。'];
  if (free < 0) return [false, `还缺 ${-free} 页。新单要整条装下，试着先留出给两条短单的位置。`];
  if (requests.length < 2) return [false, '还有更好的组合。目标是接到最多的单，把两条最短的加起来试试。'];
  return [true, '原有 2 个空页，乙结束再还 3 页。丁占 3 页，戊占 2 页，一起接下！同一请求可以使用不相邻的物理页，甲、丙照常生成。'];
}
