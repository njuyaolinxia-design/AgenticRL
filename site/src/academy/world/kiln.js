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
  if (tokens === 2048) return [true, '每条占 2048 ÷ 16 = 128 页，即 128 × 2 = 256 MiB。8 条刚好装满 2048 MiB。容量算出来了，速度还得另测。'];
  return [true, '第 2049 个词元独占新页。每条要 258 MiB，7 条共 1806 MiB。剩下的 242 MiB 装不下第 8 条。'];
}

// Numbered physical pages in a separate miniature pool. Pages for one
// request need not be adjacent. Only completed requests may be evicted.
export const pool = ['A','B','C','','A','C','B','A','','C','B','A'];
export const residents = ['A','B','C'].map(name => ({
  name, done:name === 'B', pages:pool.filter(slot=>slot===name).length,
}));
export const incoming = [
  {name:'D', pages:3}, {name:'E', pages:2}, {name:'F', pages:4},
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
  if (invalid) return [false, `${invalid.name} 还在生成答案。现在收回这些页，会丢掉它还要用的数据。再点一下 ${invalid.name} 取消回收。`];
  if (capacity === 2) return [false, '只有原来的 2 个空页。先把已结束那一单的页还给小炉，就能装下更多新单。'];
  if (free < 0) return [false, `还缺 ${-free} 页。新单要整条装下，试着先留出给两条短单的位置。`];
  if (requests.length < 2) return [false, '还有更好的组合。目标是接到最多的单，把两条最短的加起来试试。'];
  return [true, '原有 2 个空页，B 结束后还给我们 3 页。D 占 3 页，E 占 2 页，正好一起接下！同一单的页可以分散存放，A 和 C 继续工作。'];
}
