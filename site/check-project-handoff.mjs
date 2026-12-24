import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {revision} from './src/academy/verlProject/sourceTrail.js';
import {assessHandoff,candidates,decision,excerpt,file,handoffText,medianOf,passes,permalink,previousHandoff,proposal,traces} from './src/academy/verlProject/handoff.js';

const checkedOut=new URL('../frameworks/verl/',import.meta.url);
if(existsSync(new URL('verl/'+file,checkedOut))&&existsSync(new URL('.git',checkedOut))&&
  execFileSync('git',['rev-parse','HEAD'],{cwd:checkedOut,encoding:'utf8'}).trim()===revision){
  const lines=readFileSync(new URL('verl/'+file,checkedOut),'utf8').split('\n');
  for(const [n,line] of excerpt)assert.equal(line.trim(),lines[n-1].trim());
}
assert(permalink.endsWith(revision+'/verl/'+file+'#L398-L431'));
assert.equal(excerpt[1][1],'if len(response_mask) >= self.response_length:');
assert.deepEqual(traces.map(t=>t[1]>=128),[false,true,true]);
const plan={complete:true,done:4};
const canary={source:'gate',patch:'brief',design:'paired',median:'11.8',decision:'canary'};
const hold={...canary,patch:'room',median:'13.4',decision:'hold'};
for(const draft of [canary,hold]){
  const answer=assessHandoff(draft);
  assert(answer.ok);
  assert(answer.message.length<160);
  assert.deepEqual(answer.errors,{});
  const document=handoffText(draft,plan);
  const record={last:true,correct:1,patch:draft.patch,proof:answer.message};
  assert.equal(previousHandoff(record,plan),document);
  for(const invalid of [{patch:'strict'},{patch:draft.patch==='brief'?'room':'brief'},{patch:undefined},
    {last:false},{correct:0},{proof:'旧版摘要'},{proof:answer.message+' [附注]'}]){
    assert.equal(previousHandoff({...record,...invalid},plan),'');
  }
  assert.equal(previousHandoff(record,{complete:false}),'');
  assert.equal(previousHandoff(undefined,plan),'');
  for(const text of [answer.message,permalink,draft.median,'31 + 26','教学工单'])assert(document.includes(text));
  for(const f of [...proposal,decision])assert(document.includes(f.choices.find(c=>c[0]===draft[f.id])[1]));
  assert.equal(handoffText(draft,{complete:false}),'');
  for(const key of Object.keys(draft)){
    const incomplete={...draft,[key]:''};
    const checked=assessHandoff(incomplete);
    assert(checked.incomplete&&!checked.ok);
    assert.deepEqual(Object.keys(checked.errors),[key]);
    assert.equal(handoffText(incomplete,plan),'');
  }
}
assert(!handoffText(canary,plan).includes('13.4'));
assert(!handoffText(hold,plan).includes('11.8'));
assert(assessHandoff({...canary,median:' 11．80 '}).ok);
for(const value of ['11.8秒','1.18e1','+11.8','1 1.8',undefined,NaN]){
  assert(assessHandoff({...canary,median:value}).incomplete);
}
const threshold={times:[12.7,11,12],correct:22,stops:0};
assert(passes(threshold));
assert(!passes({...threshold,times:[12.7,11,12.01]}));
assert(!passes({...threshold,correct:21}));
assert(!passes({...threshold,stops:1}));
assert.deepEqual(threshold.times,[12.7,11,12]);
const issues=assessHandoff({source:'resume',patch:'strict',design:'drop',decision:'all',median:'13'});
assert(!issues.ok&&!issues.incomplete);
assert.deepEqual(Object.keys(issues.errors).sort(),Object.keys(canary).sort());
assert(assessHandoff({...canary,patch:'unknown'}).incomplete);
assert.equal(Object.keys(assessHandoff().errors).length,5);
let accepted=0;
for(const [source] of proposal[0].choices)for(const run of candidates)
 for(const [design] of proposal[2].choices)for(const [vote] of decision.choices){
   const draft={source,patch:run.id,design,decision:vote,median:medianOf(run)};
   const verdict=assessHandoff(draft);
   assert(!verdict.incomplete);
   if(verdict.ok){
     accepted++;
     assert.deepEqual({...draft,median:String(draft.median)},run.id==='brief'?canary:hold);
   }else{
     assert(verdict.message.length>0&&verdict.message.length<160);
     assert.equal(handoffText(draft,plan),'');
   }
 }
assert.equal(accepted,2);
console.log('verl handoff OK · 81 combinations, 2 release paths, numeric and reporting checks');
