// Four saved trajectories for one prompt. Only model the request count at
// _reissue_inflight_prompts, not assignment of IDs or time spent replaying.
export const scrolls = [0, 1, 2, 3];
export const firstSeals = [0, 2];
export const lastSeals = [0, 1, 3];

export function requests(seals, {finished = false, pinned = false} = {}) {
  if (finished) return 0;
  if (pinned) return scrolls.length;
  return scrolls.filter(id => !seals.includes(id)).length;
}

export function inspect(selected, count) {
  if (selected.some(id => !firstSeals.includes(id)))
    return [false, '你选到了只有笔迹的卷。笔迹说明保存了答题过程（轨迹），只有「交」字印能确认交卷。再点一下多选的卷就能取消。'];
  if (!firstSeals.every(id => selected.includes(id)))
    return [false, '还有交卷印没找到。把盖了「交」字的卷都点亮，再算补发量。'];
  const missing = requests(firstSeals);
  if (count !== missing)
    return [false, '你找全了完成印！整组还在进行，用总卷数减去有效印数，算还缺多少。'];
  return [true, '4 份减去 2 枚有效印，重启后补发 2 个请求。算出数量，还不能确定会重跑哪两个原编号。'];
}

export function thunder(count) {
  const missing = requests([]);
  if (count !== missing)
    return [false, '你预测补 ' + count + ' 份。雷击后读不到完成印，四卷虽有笔迹，却都无法确认交卷。再试一次。'];
  return [true, '雷击后两版都补 4 份。有两个印时，新版只补 2 份，旧版仍补 4 份。这是两版 verl 训练程序恢复答卷的区别。'];
}

export function checkGroup(running, finished) {
  if (running !== requests(lastSeals))
    return [false, '先看第一行。三枚印确认了三份交卷，整组还在进行，四份里还缺几份？'];
  if (finished !== requests(lastSeals, {finished: true}))
    return [false, '第一行对了。第二行已整组完成，这个恢复入口会跳过该组，还要补几份？'];
  return [true, '进行中补 1 份，整组完成补 0 份。先查整组状态，再数完成印。少发的请求数不能直接换算成节省的时间。'];
}

// The ledger is a separate example. No real external writes are performed.
export function resolveWrite(action) {
  if (action === 'reuse')
    return [true, '竹 17 已成功入账，复用原回执，账上仍只有一笔。工作区重建不会撤销外部写入。查不清时要先暂停，核实后再行动。'];
  if (action === 'retry')
    return [false, '模拟重写后多了一笔！外部账本不会自动去掉重复的记录。回信丢失也可能早已入账。模拟已复原，请按原编号查证。'];
  return [false, '暂缓能避免重复写。此处已有同一操作的可信成功记录，可以取回结果，让任务继续。'];
}
