// A simulated external ledger. A timeout or an empty workspace is never
// sufficient evidence that a remote write failed.
export const ledger = [
  {id:16, receipt:'07'},
  {id:17, receipt:'08'},
  {id:18, receipt:null},
];

export function locate(id, rewrite) {
  if (rewrite) return [false, '重写会多记一笔竹 17。已撤销模拟。回信丢失时，账可能已经记好了。先按这笔操作的编号查账。'];
  if (id !== 17) return [false, id === 18
    ? '竹 18 的外部结果仍未知。找回这次操作的编号，别拿别人的回信。'
    : '回执 07 属于竹 16。每次写入都有自己的编号，先对上这次的竹 17。'];
  return [true, '竹 17 已经入账，只是回信丢了。取回回执 08 继续任务，账簿仍然只有一笔竹 17。'];
}

export const assets = [
  {name:'临时文件', local:true},
  {name:'外部原账', local:false},
  {name:'测试程序', local:true},
];

export function rebuild(cleared) {
  const remote = assets.findIndex(asset => !asset.local);
  if (cleared.includes(remote))
    return [false, '外部原账在另一台服务上。重建只能清理本地，再点一下原账，把它留在箱外。'];
  const missed = assets.find((asset, i) => asset.local && !cleared.includes(i));
  if (missed) return [false, '沙箱里的' + missed.name + '也会随着旧沙箱一起清理。'];
  return [true, '文件被删除，测试程序停止了。外部账本还在。现在仍不确定 18 号有没有记上，先暂停这笔任务，查清再做决定。'];
}

export const actions = ['复用', '隔离', '重试'];
export const orders = [
  {id:18, status:'外部结果未知', action:'隔离', tip:'还不确定是否写入，先隔离，查清再继续。'},
  {id:19, status:'确认未执行', action:'重试', tip:'确认没有执行过，且支持按编号去重，可以用原编号重试。'},
  {id:17, status:'已有回执 08', action:'复用', tip:'已经写入一次，直接取回成功回执。'},
];

export function dispatch(routes) {
  const mistake = orders.find((order, i) => routes[i] !== order.action);
  if (mistake) return [false, '竹 ' + mistake.id + ' ' + mistake.tip + '其他选择已保留。'];
  return [true, '竹 17 复用原回执，竹 18 隔离待查，竹 19 按原编号重试。只有服务端保证同一编号不重复生效，才能靠这个编号防止重复写入。'];
}
