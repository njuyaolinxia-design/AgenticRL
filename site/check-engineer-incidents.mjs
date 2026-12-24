import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {revision} from './src/academy/verlProject/sourceTrail.js';
import {samples,replay,dutyVerdict,budgets,job,ledger,memoryVerdict} from './src/academy/engineer/incidents.js';
import {stationById,issueLink} from './src/academy/engineer/route.js';

for(const [id,issue] of [['duty',2150],['memory',855]]){
  assert.equal(issueLink(stationById(id).issue),'https://github.com/verl-project/verl/issues/'+issue);
}
const keys=['strict','flexible'];
assert.deepEqual(samples.map(text=>keys.map(k=>replay(text)[k].score)),[[1,1],[0,1],[0,0],[0,1]]);
assert.equal(replay(samples[3]).strict.token,'67');
assert.equal(replay(samples[3]).flexible.token,'68');
const clipped='#### 68'+'舟'.repeat(294),fits='#### 68'+'🚣'.repeat(293);
const cases=[...samples,'','#### 68.','#### 68。再验 2 次。','#### 65 #### 68','####68','####  68','#### 6,8',
  '#### -68','#### 68.0',clipped,fits,'.','....','#### 68 .','#### ０６８'];
assert.equal(replay(clipped).strict.score,0);
assert.equal(replay(fits).strict.score,1);
// In the local development workspace, compare the JS exercise with both
// functions of the exact pinned Python commit. Pages CI has no checkout.
const checkout=fileURLToPath(new URL('../frameworks/verl/',import.meta.url));
const local=existsSync(checkout+'.git');
if(local){
  const source=execFileSync('git',['-C',checkout,'show',revision+':verl/experimental/reward_loop/reward_score/gsm8k.py'],{encoding:'utf8'});
  const script=source+`
import sys, json
print(json.dumps([{m: dict(token=extract_solution(s,m),score=compute_score(s,"68",m))
                   for m in ("strict","flexible")} for s in json.load(sys.stdin)]))
`;
  const real=execFileSync('python3',['-c',script],{input:JSON.stringify(cases),encoding:'utf8'});
  assert.deepEqual(cases.map(replay),JSON.parse(real));
}

function verify([actual,note],expected){
  assert.equal(actual,expected,note);
  assert.ok(note.length&&note.length<=85&&!note.includes('\n'),note);
}
for(const sample of [null,1,2,3,4]){
  for(const action of [null,'replace','restart','split']){
    verify(dutyVerdict(sample,action),sample===4&&action==='split');
  }
}
assert.deepEqual(budgets.map(t=>ledger(t).left),[-2,2,6,10,14]);
assert.deepEqual(ledger(20000).batches,[20,20,8]);
assert.throws(()=>ledger(15000),RangeError);
for(const tokens of budgets){
  const {batches,peak,left,safe}=ledger(tokens);
  assert.equal(batches.reduce((a,b)=>a+b),job.attempts);
  assert.ok(batches.every(n=>n>0&&n*job.length<=tokens));
  assert.equal(peak+left,job.capacity);
  assert.equal(safe,left>=job.margin);
  for(const stage of [null,'generate','backward','save']){
    for(const verifyPlan of [null,'once','repeat','change']){
      verify(memoryVerdict(stage,tokens,verifyPlan),stage==='backward'&&tokens===16000&&verifyPlan==='repeat');
    }
  }
}
console.log('OK verl #2150 判分回放和 #855 峰值预算与复测'+(local?'，与固定版评分函数核对 '+cases.length+' 组输入':''));
