import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {inspectTrace,revision,sourceURL,trail} from './src/academy/verlProject/sourceTrail.js';

const checkout=fileURLToPath(new URL('../frameworks/verl/',import.meta.url));
const local=existsSync(checkout+'.git');
const files=new Map();
const targets=[106,504,501,398,725];
const filesInOrder=['main_ppo.py','streaming_dataloader.py','tool_agent_loop.py','tool_agent_loop.py','trainer_base.py'];
const launcher=readFileSync(new URL('./static/labs/run_pairs.sh',import.meta.url),'utf8');
assert.ok(launcher.includes(revision));
assert.deepEqual(trail.map(s=>s.target),targets);
assert.deepEqual(trail.map(s=>s.file.split('/').at(-1)),filesInOrder);

function source(file){
  if(!files.has(file)){
    const text=execFileSync('git',['-C',checkout,'show',revision+':verl/'+file],{encoding:'utf8'});
    files.set(file,text.split('\n'));
  }
  return files.get(file);
}

let excerpts=0;
for(const [idx,stop] of trail.entries()){
  const [file,from,to,label]=stop.link;
  assert.ok(label&&stop.intro&&stop.question&&stop.bridge);
  assert.ok(from>0&&to>=from);
  assert.equal(sourceURL(file,from,to),'https://github.com/verl-project/verl/blob/'+revision+'/verl/'+file+'#L'+from+'-L'+to);
  if(local)assert.ok(source(file).length>=to);
  assert.equal(stop.lines.filter(([line])=>line===stop.target).length,1);
  assert.equal(new Set(stop.lines.map(row=>row[0])).size,stop.lines.length);
  for(const [line,code,hint] of stop.lines){
    excerpts++;
    assert.ok(code&&hint&&line>0);
    if(local)assert.equal(source(stop.file)[line-1].trim(),code,stop.file+'#L'+line);
    if(line===targets[idx])continue;
    const picks=targets.with(idx,line);
    const fail=inspectTrace(picks,'16');
    assert.equal(fail.ok,false);
    assert.equal(fail.broken,idx);
    assert.ok(fail.message.includes(hint));
  }
}
assert.equal(inspectTrace([],'16').broken,0);
for(const bad of ['','8','96','-16','16.5','1.6e1','0x10','16次',null]){
  const result=inspectTrace(targets,bad);
  assert.equal(result.ok,false);
  assert.equal(result.broken,5);
}
assert.equal(inspectTrace(targets,'16').ok,true);
console.log('verl 源码走读通过五个断点和批次验收，'+(local?'已核对 '+excerpts+' 行固定版源码。':'当前无 verl 检出，仅核对站内题目和链接结构。'));
