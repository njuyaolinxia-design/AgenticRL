// One question, one immutable verifier and one original submission per ID.
// Only final scores count. A retry is allowed to arrive before its timeout.
export const roster = [...'ABCDEFGH'];

export function audit(rows) {
  const result = {missing:[],pending:[],conflict:[],duplicate:[],judged:[],unresolved:[]};
  for (const id of roster) {
    const items = rows.filter(row=>row.id===id);
    const scores = items.map(row=>row.value).filter(x=>x===0 || x===1);
    const distinct = new Set(scores);
    if (scores.length > distinct.size) result.duplicate.push(id);
    if (!items.length) result.missing.push(id);
    else if (!scores.length) result.pending.push(id);
    else if (distinct.size>1) result.conflict.push(id);
    else {
      result.judged.push(id);
      continue;
    }
    result.unresolved.push(id);
  }
  result.coverage = result.judged.length*100/roster.length;
  return result;
}

// Shuffle with an injectable source for deterministic tests. The groups can
// differ in size, so counting rows or reusing the previous percentage fails.
function shuffled(items, random) {
  const list = items.slice();
  for (let i=list.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1));
    [list[i],list[j]] = [list[j],list[i]];
  }
  return list;
}
export function newBatch(random=Math.random, previous) {
  const ids = shuffled(roster,random);
  if (ids[0] === previous?.missing[0]) [ids[0],ids[1]]=[ids[1],ids[0]];
  const missing=ids.shift(), timeout=ids.shift(), conflict=ids.shift();
  const repeat=ids.shift(), passed=ids.shift(), failed=ids.shift();
  const events=[
    [timeout,'超时'],[conflict,0],[conflict,1],
    [repeat,1],[repeat,1],[passed,1],[failed,0],
  ];
  if (random()<0.5) events.push([ids.shift(),'异常']);
  for (const id of ids) events.push([id,random()<0.5?0:1]);
  // The late batch varies which attempts get a final result, and may introduce
  // a fresh conflict or a harmless replay. Both branches include a real zero.
  const late = random()<0.5 ? [[timeout,0],[repeat,1]] : [[missing,0],[passed,0]];
  if (random()<0.5) late.push([late[0][0]===timeout ? missing : timeout, 1]);
  const wrap = list=>shuffled(list,random).map(([id,value])=>({id,value}));
  const rows=wrap(events), extra=wrap(late);
  return {rows,extra,before:audit(rows),after:audit(rows.concat(extra))};
}

export const fields = [
  [['duplicate','同分重送'],['missing','完全没回信'],['pending','只报超时或异常'],['conflict','分数冲突'],['coverage','判定覆盖率']],
  [['unresolved','仍需核查的编号'],['coverage','新的判定覆盖率']],
];

export function receiptLabel(value) {
  return typeof value==='number'?value+' 分':value;
}
export function checkField(name,input,answer,rows) {
  const text = (input||'').normalize('NFKC').trim().toUpperCase();
  if (!text) return '请先填写这一格。';
  if (name==='coverage') {
    const n = text.replace(/%$/,'').trim();
    if (!/^\d+(\.\d+)?$/.test(n) || Number(n)>100) return '填 0 到 100 之间的百分数，可以带小数。';
    if (Number(n)===answer.coverage) return '';
    return '先按编号数出有唯一确定分数的答卷，记得算上真零分。再除以应交的 8 份，乘 100。';
  }
  const letters = text.replace(/[\s,、]+/g,'');
  if (!letters || [...letters].some(id=>!roster.includes(id))) return '只填名单中的字母，可用逗号或空格分开。';
  if (new Set(letters).size !== letters.length) return '同一个编号只填一次。';
  const expected = answer[name];
  const extra = [...letters].find(id=>!expected.includes(id));
  if (extra) {
    const hits = rows.flatMap(({id,value},i)=>id===extra?['第 '+(i+1)+' 条为'+receiptLabel(value)]:[]);
    return extra+' 卷'+(hits.length?hits.join('，'):'没有任何回执')+'。请重新核对它的归类。';
  }
  if (letters.length < expected.length) return '还有编号没填。逐个核对 A 到 H，已确认的 0 分也算已判。';
  return '';
}
