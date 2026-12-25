import brand from '../../../brand.cjs';
// A deterministic replay of synthetic counts. Every paired run uses the same
// scoring rule and window. An expired answer is the only kind of rejection here.
export const scrolls = [8, 7, 8, 7, 8];
export const lotSize = 24;
export const validLots = scrolls.map(version => version === 8);

export function measure(made, rejected, seconds = 20) {
  const used = made - rejected;
  return {made, rejected, seconds, used, speed:used / seconds, loss:rejected / made};
}
export const original = measure(100, 0);
export function tally(kept) {
  const made = scrolls.length * lotSize;
  return measure(made, made - kept.filter(Boolean).length * lotSize, 16);
}
export function compare(kept, faster) {
  if (kept.some((on,i) => on && !validLots[i])) {
    return [false, '还有 v7 混在里面。训练只收 v8，点一下过期的卷把它移走。'];
  }
  if (validLots.some((good,i) => good && !kept[i])) {
    return [false, '你还移走了可用的 v8。再点一次就能放回去。'];
  }
  if (faster !== 'old') return [false, '新版在 16 秒里生成 120 份，其中 48 份已过期。用剩下的 72 份除以 16 秒，再比一次。'];
  return [true, '旧版每秒可用 100 ÷ 20 = 5 份。新版只有 72 ÷ 16 = 4.5 份。每秒能用于训练的份数，就是这里说的有效吞吐。'];
}

export const limit = 0.1;
export const gears = [measure(80, 0), measure(110, 4), measure(120, 6), measure(140, 20)];
export const eligible = row => row.loss <= limit;
export const fastest = Math.max(...gears.filter(eligible).map(row => row.speed));
export const baseline = 2;
export const variant = gears.findIndex(row => eligible(row) && row.speed === fastest) + 1;
export function lockGear(seen, selected) {
  if (!gears.every((_,i) => seen.includes(i+1))) {
    return [false, '还有没试过的档位。点完四档才有完整的对照。'];
  }
  const row = gears[selected - 1];
  if (!row) return [false, '点一下想锁定的档位。'];
  if (!eligible(row)) {
    return [false, '这一档每秒可用 ' + row.speed + ' 份，但过期了 ' + (row.loss*100).toFixed(1) + '%，越过了 10% 的红线。'];
  }
  if (row.speed < fastest) return [false, '过期率达标了。再看看达标的档位里，还有哪一档每秒能送入更多可用样本？'];
  return [true, '并发 3 每秒可用 5.7 份，过期率 5%。这是一次试跑的结果，要再做几对实验检查是否稳定。'];
}

// Independent samples after the initial sweep. Both sides of each pair see
// the same input sequence. Keep the counterexample in the second pair.
export const pairs = [
  [measure(111, 5), measure(121, 7)],
  [measure(113, 3), measure(117, 9)],
  [measure(108, 4), measure(122, 10)],
];
export const allRuns = pairs.map((_,i) => i);
export function checkSetup(machine, dataset) {
  if (machine !== 1) return '原方案跑在一号机。改用另一台，提速可能来自机器，先把设备对齐。';
  if (dataset !== '甲') return '原方案用甲题集。换题也会改变答题速度，先让两档做同一批题。';
  return '';
}
export function average(selected, column) {
  const total = key => selected.reduce((sum,i) => sum + pairs[i][column][key], 0);
  return selected.length ? total('used') / total('seconds') : null;
}
const before = average(allRuns, 0);
const after = average(allRuns, 1);
const totals = column => pairs.reduce((sum,pair) => sum + pair[column].used, 0);
// Both arms ran for exactly 60 seconds. Round once, after dividing the counts.
const gain = (Math.round((totals(1) - totals(0)) * 10000 / totals(0)) / 100).toFixed(2);
export const conclusion = '每秒可用份数从 ' + before.toFixed(2) + ' 增到 ' + after.toFixed(2) + '，提高约 ' + gain + '%。';
export function compareRuns(choice) {
  if (choice !== variant) return [false, '并发 2 只在第二组更快。每次用时相同，可以把每列的三次速度相加再除以 3。'];
  return [true, conclusion + '第二组新方案却慢了，三组模拟数据还不足以保证真机提速。'];
}
export function checkReport(selected, rollback) {
  if (!allRuns.every(i => selected.includes(i))) {
    if (selected.length === 2 && !selected.includes(1)) {
      return [false, '漏了第二组，恰好是并发 3 落后的一组。只留下胜场，会高估提速。'];
    }
    return [false, '只选一部分会改变均值。让复验者看到全部三组数据，包括并发 3 落后的那一组。'];
  }
  if (rollback !== baseline) return [false, '出问题时要回到已经验证过的原设置。对照实验中原方案同时处理几份？'];
  return [true, '白龙收下了三组原始记录和回退方案。复验卷可下载，换到真机时要另测质量、故障和资源成本。'];
}

export function reportText() {
  const row = (result, gear, group) => [group, gear, result.seconds, result.made, result.rejected,
    result.used, result.speed.toFixed(2), (result.loss*100).toFixed(2)].join(',');
  return [
    brand.siteName+' · 问道峰复验卷',
    '教学模拟 v1，固定样例回放，未经 GPU 或真实模型验证。',
    '',
    '复验方法',
    '一号机，甲题集，每档每次 20 秒。每组两档使用同一输入序列，只改变并发数。',
    '本例只剔除过期回答。有效吞吐 = (生成份数 − 过期份数) / 秒数。',
    '过期率 = 过期份数 / 生成份数，要求不高于 10%。',
    '',
    '档位初筛（不计入复验均值）',
    '组别,并发数,耗时秒,生成份数,过期份数,可用份数,每秒可用份数,过期率%',
    ...gears.map((item,i) => row(item, i+1, '试跑')),
    '',
    '三组复验',
    '组别,并发数,耗时秒,生成份数,过期份数,可用份数,每秒可用份数,过期率%',
    ...pairs.flatMap(([a,b],i) => [row(a, baseline, i+1), row(b, variant, i+1)]),
    '',
    '合并口径为三次可用总数除以三次总秒数，按未舍入的结果计算相对变化。',
    conclusion,
    '并发 3 在第二组落后。只支持本模拟数据下的比较，不能推断真机或学习质量。',
    '若过期率超过 10%，将并发数从 3 调回 2，再用同一批题复测。',
    '',
  ].join('\n');
}
