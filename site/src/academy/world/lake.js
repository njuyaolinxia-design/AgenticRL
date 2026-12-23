// The first batch was evaluated by the same deterministic checker. A missing
// result is distinct from a real zero. Only the last scene uses a new batch.
export const scripts = ['甲', '乙', '丙', '丁'];
export const receipts = [1, 1, 1, null];
export const forged = receipts.map(score => score ?? 0);
export const finalScores = [1, 0, 1, 1];

export function inspect(marked) {
  const mistaken = marked.find(i => receipts[i] !== null);
  if (mistaken !== undefined)
    return [false, scripts[mistaken] + '卷有真实回执。再点一次恢复它，别丢掉已知的分数。'];
  if (receipts.some((score, i) => score === null && !marked.includes(i)))
    return [false, '还有没有回执的卷子。超时只能说明判分没有按时返回。'];
  return [true, '丁卷还没有成绩。填 0 会把四卷的平均分写成 0.75，让甲卷看起来比平均高 0.25。先暂停整组计算。'];
}

export const original = '丁 04';
export const version = 'v2';

export function recheck(paper, checker) {
  if (paper !== original)
    return [false, '改写的答卷是一次新尝试。即使它能得满分，你还是不知道丁 04 原来能得几分。'];
  if (checker !== version)
    return [false, '其他三份都用 v2 判分。改用新版会混入规则变化，请保持判题器版本一致。'];
  return [true, '同一份丁 04 用 v2 重判得 1 分。四份全是 1，均值也是 1，甲卷比均值高 0 分。先前多出的 0.25 消失了。'];
}

export function deviations(center) {
  return finalScores.map(score => score - center);
}

export function balance(center) {
  const sum = deviations(center).reduce((a, b) => a + b, 0);
  if (sum !== 0)
    return [false, '四份差值合计 ' + signed(sum) + '。减去的数' + (sum > 0 ? '偏小，往右调。' : '偏大，往左调。')];
  return [true, '均值是 3 ÷ 4 = 0.75。三份各高 0.25，乙卷低 0.75，正负恰好抵消。这里只练 GRPO 中减去组内均值的一步。'];
}

export function signed(n) {
  return n > 0 ? '+' + n : String(n).replace('-', '−');
}
