import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {regions} from '../world/regions.js';
import {notebook} from './notebook.js';

assert.deepEqual(Object.keys(notebook),regions.map(r=>r.id));
let count=0;
for(const {id} of regions){
  const entry=notebook[id];
  assert(entry.title&&entry.tip&&entry.input,id);
  assert(entry.cases.length>=2,id);
  const outcomes=new Set();
  for(const [label,input,note] of entry.cases){
    assert(label&&note,id);
    const {code,output}=entry.run(input);
    const printed=execFileSync('python3',['-I','-X','utf8','-c',code],{encoding:'utf8'}).trimEnd();
    assert.equal(printed,String(output),id+' · '+label);
    outcomes.add(printed);
    count++;
  }
  assert(outcomes.size>1,id+' 应至少能看到两种结果');
}
console.log('八境代码实战 · '+count+' 组网页预览与 Python 输出一致');
