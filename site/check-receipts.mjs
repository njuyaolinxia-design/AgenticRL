import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {audit,checkField,fields,newBatch,roster} from './src/components/receiptModel.mjs';

let seed=41;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
let last;
const initial=new Set(),final=new Set();
for(let i=0;i<512;i++){
  const {rows,extra,before,after}=newBatch(random,last);
  if (last) assert.notDeepEqual(last.missing,before.missing);
  last=before;
  initial.add(before.coverage);
  final.add(after.coverage);
  assert.equal(before.duplicate.length,1);
  assert.equal(before.conflict.length,1);
  assert.equal(before.missing.length,1);
  assert.ok(before.pending.length>0);
  assert.ok(after.unresolved.length>0);
  for (const [stage,events,answer] of [[0,rows,before],[1,rows.concat(extra),after]]){
    assert.equal(answer.unresolved.length+answer.judged.length,8);
    assert.deepEqual(audit([...events].reverse()),answer);
    const doubled=audit(events.concat(events));
    assert.equal(doubled.coverage,answer.coverage);
    assert.deepEqual(doubled.unresolved,answer.unresolved);
    for (const [key] of fields[stage]){
      const value=key==='coverage'?answer.coverage+'％':[...answer[key]].reverse().join('，').toLowerCase();
      assert.equal(checkField(key,value,answer,events),'');
      assert.ok(checkField(key,'',answer,events));
      if (key==='coverage'){
        for(const bad of ['1e2','0x32',' % ','66,5','-1','0','NaN','以及','101']){
          assert.ok(checkField(key,bad,answer,events));
        }
      }else{
        assert.ok(checkField(key,answer[key][0].repeat(2),answer,events));
        assert.ok(checkField(key,roster.find(id=>!answer[key].includes(id)),answer,events));
        assert.ok(checkField(key,answer[key].slice(1).join(''),answer,events));
      }
    }
  }
}
assert.ok(initial.size>=2 && final.size>=3);
const sample = [{id:'A',value:0},{id:'B',value:1},{id:'A',value:'超时'},
  {id:'C',value:'异常'},{id:'D',value:1},{id:'D',value:0},{id:'B',value:1}];
const verdict = audit(sample);
assert.deepEqual(verdict.judged,['A','B']);
assert.deepEqual(verdict.pending,['C']);
assert.deepEqual(verdict.conflict,['D']);
assert.deepEqual(verdict.missing,['E','F','G','H']);
assert.deepEqual(verdict.duplicate,['B']);
assert.equal(verdict.coverage,25);
assert.equal(checkField('unresolved','Ｃ、Ｄ E  F g,h',verdict,sample),'');
assert.match(checkField('missing','A',verdict,sample),/第 1 条为0 分.*第 3 条为超时/);

// Exercise the actual article snippet as well as the standalone lab.
const article=readFileSync(new URL('./docs/advanced/sandbox.md',import.meta.url),'utf8');
const block=article.match(/```python\n(receipts = [\s\S]+?)\n```/)[1];
const py=code=>execFileSync('python3',['-X','utf8','-c',code],{encoding:'utf8'}).trim();
for(const [change,coverage,pending] of [
  ['',0.5,"['C', 'D']"],
  ['receipts.append(receipts[0])',0.5,"['C', 'D']"],
  ['receipts.pop()',0.5,"['C', 'D']"],
  ['receipts.append(("C", 0.0, {}))',0.75,"['D']"],
  ['receipts.append(("A", 0.0, {}))',0.25,"['A', 'C', 'D']"],
]){
  const code=block.replace('scores = {key',change+'\nscores = {key');
  assert.ok(py(code).endsWith('待核查 '+pending+'\n覆盖率 '+coverage));
}
const out=execFileSync('python3',['-X','utf8','static/labs/receipts.py','--check'],{cwd:new URL('.',import.meta.url),encoding:'utf8'});
assert.match(out,/通过 7 组样例/);
console.log('回执排障通过 512 轮双批核算、输入检查、课内示例变式和 Python 回归测试。');
