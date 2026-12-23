// Each step describes an observable change in the experiment. Revisiting a
// page, reading a solution or resetting a simulator does not finish a lab.
const labs = [
  ['j1', '观察、动作和奖励', '选一次航向，翻开全部三张记录'],
  ['j2', '给出发和到岸消息配对', '找同一艘船的到岸消息', '再选同一趟的消息', '数出前四条里配齐的趟数'],
  ['j3', '得分和估值更新', '不勾选更新，划到对岸一次', '勾选更新，再划到对岸一次'],
  ['j4', '折扣和两步估值', '划到第二趟的桥边，拖动滑块改变折扣'],
  ['j5', '缺失的判卷分数', '把 B 卷设为「超时计零」', '选择「重判 B 原卷」，对照 A 卷的差值'],
  ['j6', '成功率和判定覆盖率', '补回全部 20 条结果，让覆盖率达到 100%'],
  ['crossing', '探索和选路', '选「只走估值高的路」', '开启「偶数趟试远路」，把折扣调到 0.3'],
  ['s1', '词元来源和掩码', '标对三段来源，让工具返回的编号与请求匹配'],
  ['s2', '颠倒判卷的后果', '按对错打分，更新 10 次', '切到「对错颠倒」，对比更新 10 次的结果'],
  ['s3', '队列和版本差', '每秒到达 24 份、最多训练 8 份，设为「最多落后 1 版」'],
  ['s4', '新卡给生成还是训练', '留 1 个测试位，把新卡给生成', '仍留 1 个测试位，把新卡给训练'],
  ['s5', '双副本权重发布', '选「就绪即开放」，第 3 秒派给甲', '选「两台一起开放」，第 3 秒仍派给甲'],
  ['s6', '中断后补发', '保留至少一份已交答卷，关闭「保留交卷记录」'],
  ['memory', '单卡显存账本', '在推理中多加请求，直到超出 24 GB', '切换到训练，查看新增的开销'],
  ['hardware', '计算与带宽的分界', '拉高每字节的运算次数，直到先碰到计算上限'],
  ['parallel', '并行分片显存', '保持 7B、8 卡，切到「完全复制」', '保持 7B、8 卡，切到 ZeRO-1'],
  ['inference', 'KV 缓存分页', '点「多 1 个词元」，观察第 129 页的空位'],
];

function page(id) {
  if (id === 'crossing') return '/crossing/';
  if (id.startsWith('j')) return '/journey/' + id.slice(1) + '/';
  if (id.startsWith('s')) return '/systems/' + id.slice(1) + '/';
  return '/docs/advanced/' + id + '/';
}

export const labCatalog = labs.map(([id, title, ...steps]) =>
  ({id, title, steps, goal: steps.join('。') + '。', path: page(id) + '#lab'}));
