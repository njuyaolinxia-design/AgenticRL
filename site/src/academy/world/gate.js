// Two replicas, one coordinated release. In this exercise the dispatcher
// may only send the order when BOTH replicas report v8 ready.
export const doors = [{name:'甲', at:2}, {name:'乙', at:5}];
export const arrival = 3;
export const opening = Math.max(arrival, ...doors.map(d=>d.at));
export function releaseResult(tick) {
  if (tick < opening) return [false, `乙还在装载。甲虽能工作，这一批约定两座关一起放行。把时钟往后拨。`];
  if (tick > opening) return [false, `两边都已就绪，但多等了 ${tick-opening} 秒。往前拨，找两盏灯第一次同时亮起的时刻。`];
  return [true, '甲在第 2 秒装好，乙在第 5 秒装好。第 3 秒到达的请求等了 2 秒。若允许各自就绪就接单，甲本可以更早开工。'];
}

export const target = 8;
export const stamps = ['收下','隔离','待查'];
export const receipts = [
  {id:'云 17', actual:7},
  {id:'云 18', actual:8},
  {id:'云 19', actual:null},
];

export function stampFor(actual) {
  if (actual === null) return '待查';
  return actual === target ? '收下' : '隔离';
}
export function auditResult(decisions) {
  const blank = receipts.find(r=>!decisions[r.id]);
  if (blank) return [false, `${blank.id} 还没盖印，先给每单选一种处理办法。`];
  for (const {id, actual} of receipts) {
    if (decisions[id] === stampFor(actual)) continue;
    if (actual === null) return [false, `${id} 的回执还没到。既无法确认版本正确，也不能断定用错了。先留下单号追查。`];
    if (actual !== target) return [false, `${id} 的要求是 v8，实际却用了 v${actual}。保留证据，别让它混进这批数据。`];
    return [false, `${id} 有 v8 回执，满足这一批的版本要求，可以送入训练。`];
  }
  return [true, '只有云 18 确实用了 v8，可以参加训练。云 17 用了 v7，先隔离。云 19 还不知道用哪版，要按单号查回执。'];
}

// This later experiment has its own policy. An independent training stream
// keeps advancing while this batch queues. Age is measured in VERSION steps.
export const parcels = [
  {id:1, version:8, ready:5},
  {id:2, version:9, ready:6},
  {id:3, version:7, ready:6},
];
export const currentVersion = tick=>tick+3;
export function age(parcel, tick) {
  return tick < parcel.ready ? null : currentVersion(tick)-parcel.version;
}
export function batchResult(tick, picked) {
  const batch = parcels.filter(p=>picked.includes(p.id));
  if (batch.length !== 2) return [false, '这一批恰好需要两份。选取两份已送达的答卷，再检查它们是否还在允许的版本范围内。'];
  for (const parcel of batch) {
    const gap = age(parcel, tick);
    if (gap === null) return [false, `${parcel.id} 号卷要到第 ${parcel.ready} 秒才送达。向后拨一格，再看有哪些卷可用。`];
    if (gap > 1) return [false, `${parcel.id} 号卷由 v${parcel.version} 写成，取卷时已经是 v${currentVersion(tick)}，落后 ${gap} 版。可提前取卷，或换一份更新的。`];
  }
  return [true, '第 6 秒用 v9 训练。1 号卷是 v8，落后 1 版。2 号卷也是 v9。3 号卷是 v7，落后 2 版。再等一秒，1 号卷也会过期。'];
}
