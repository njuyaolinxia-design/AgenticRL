import assert from 'node:assert/strict';
import test from 'node:test';
import {
  validLots, tally, compare, gears, lockGear, variant, pairs, checkSetup,
  average, compareRuns, allRuns, checkReport, reportText,
} from './peak.js';

test('问道峰 · 五卷筛选的 32 种组合，须排除全部过期样本再比较', () => {
  const wins = [];
  for (let bits=0; bits<32; bits++) {
    const kept = Array.from({length:5}, (_,i)=>Boolean(bits & (1<<i)));
    const row = tally(kept);
    assert.equal(row.used+row.rejected,120);
    assert.equal(row.used, 24*kept.filter(Boolean).length);
    if (compare(kept,'old')[0]) wins.push(kept);
    assert.equal(compare(kept,'new')[0],false);
  }
  assert.deepEqual(wins,[[true,false,true,false,true]]);
  assert.deepEqual(validLots,wins[0]);
  assert.equal(tally(validLots).speed,4.5);
});

test('问道峰 · 同时约束过期率和有效吞吐', () => {
  const seen = [1,2,3,4];
  assert.equal(lockGear([1,2,3],3)[0],false);
  const winners = seen.filter(n=>lockGear(seen,n)[0]);
  assert.deepEqual(winners,[3]);
  assert.equal(variant,3);
  for (const row of gears) {
    assert.equal(row.speed,(row.made-row.rejected)/row.seconds);
    assert.equal(row.loss,row.rejected/row.made);
  }
  assert.ok(gears[3].speed>gears[2].speed && gears[3].loss>0.1);
  assert.equal(gears[2].loss,0.05);
});

test('问道峰 · 同机同题对照，不能抹掉第二组逆转', () => {
  for (const machine of [1,2]) for (const set of ['甲','乙']) {
    assert.equal(!checkSetup(machine,set),machine===1 && set==='甲');
  }
  assert.equal(average([],0),null);
  assert.equal(average(allRuns,0),320/60);
  assert.equal(average(allRuns,1),334/60);
  assert.equal(compareRuns(2)[0],false);
  assert.equal(compareRuns(3)[0],true);
  assert.ok(pairs[1][0].speed>pairs[1][1].speed);
  for (let bits=0; bits<8; bits++) {
    const keep = allRuns.filter(i=>bits & (1<<i));
    for (const rollback of [null,1,2,3,4]) {
      assert.equal(checkReport(keep,rollback)[0],bits===7 && rollback===2);
    }
  }
  assert.equal(checkReport([2,1,0],2)[0],true);
  assert.match(checkReport([0,2],2)[1],/第二组/);
});

test('问道峰 · 复验卷保留原始计数、回退操作及模拟边界', () => {
  const report = reportText();
  assert.match(report,/教学模拟/);
  assert.match(report,/4\.38%/);
  assert.match(report,/从 3 调回 2/);
  const rows = report.split('\n').filter(s=>/^\d,/.test(s));
  assert.equal(rows.length,6);
  for (const raw of rows) {
    const [group,gear,seconds,made,rejected,used,speed,loss] = raw.split(',').map(Number);
    assert.equal(seconds,20);
    assert.equal(made-rejected,used);
    assert.equal(used/seconds,speed);
    assert.equal(Number((rejected/made*100).toFixed(2)),loss);
    assert.equal(speed,pairs[group-1][gear-2].speed);
  }
});
