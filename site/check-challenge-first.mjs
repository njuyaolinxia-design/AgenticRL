import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {cases,training} from './src/academy/challenge/first.js';
import {revision} from './src/academy/verlProject/sourceTrail.js';

const [signal,memory]=cases;
assert.deepEqual(cases.map(t=>t.id),['signal','memory']);
function configurations(t){
  return t.controls.reduce((rows,[key,,options])=>rows.flatMap(r=>
    options.map(([value])=>({...r,[key]:value}))),[{}]);
}
for(const t of cases){
  const all=configurations(t);
  assert.equal(all.length,12);
  assert(!t.accept(all[0]));
  assert(!t.accept({}));
  assert.throws(()=>t.run({}),RangeError);
  const passed=all.filter(t.accept);
  assert.equal(passed.length,1);
  assert.equal(Object.keys(all[0]).filter(k=>all[0][k]!==passed[0][k]).length,1);
  for(const config of all){
    const {metrics,trace}=t.run(config);
    assert(trace.length>0);
    assert(metrics.every(([key,val])=>key&&val&&!/NaN/.test(val)));
    assert.deepEqual(t.run(config),{metrics,trace});
  }
  for(const id of t.required){
    const {kind}=t.evidence.find(item=>item.id===id);
    assert(t.evidence.some(item=>item.kind===kind&&!t.required.includes(item.id)));
  }
  for(const [choices,solution] of [[t.causes,t.cause],[t.fixes,t.fix],[t.checks,t.check]]){
    assert.equal(choices.filter(([id])=>id===solution).length,1);
    assert(choices.length>=3&&choices.every(([,label,why])=>label&&why));
  }
}
const baseline=configurations(signal)[0];
const scores=c=>signal.run({...baseline,...c}).metrics.map(r=>r[1]);
assert.deepEqual(scores({}),['31/96 份','31/48 组','4/5 通过']);
assert.deepEqual(scores({cleanup:'suffix'}),['66/96 份','16/48 组','5/5 通过']);
assert.deepEqual(scores({cleanup:'all'}),['66/96 份','16/48 组','2/5 通过']);
assert(!signal.accept({...baseline,cleanup:'suffix',sample:'original'}));
assert(!memory.accept({prompts:'9',copies:'2',cards:'3'}));
assert(memory.accept({prompts:'6',copies:'2',cards:'3'}));

// Cross-check the replay against the Python CLI using freshly generated logs.
// If a checkout exists, execute the same fixed scoring code and only the
// configuration-validation fragment shown in the evidence. No GPU is needed.
const checkout=fileURLToPath(new URL('../frameworks/verl/',import.meta.url));
const local=existsSync(checkout+'.git');
const source=file=>execFileSync('git',['-C',checkout,'show',revision+':verl/'+file],{encoding:'utf8'});
const labs=fileURLToPath(new URL('./static/labs/',import.meta.url));
const script=String.raw`
import ast,json,sys,tempfile,subprocess
from types import SimpleNamespace as NS
from pathlib import Path
labs=Path(sys.argv[1])
sys.path.insert(0,str(labs))
from punctuation import read_pairs,replay,different
from rescore import reference
with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)/"cpu"
    subprocess.run([sys.executable,str(labs/"verl_project.py"),"--out",str(folder)],check=True,stdout=subprocess.DEVNULL)
    pairs=read_pairs([folder/"events.jsonl"])
scorer=reference(Path(sys.argv[2])) if sys.argv[2] else None
original,incident,fixed=replay(pairs,scorer)
assert original==fixed
data=json.load(sys.stdin)
expected=[]
for goals,decisions in data["training"]:
    for i,bit in enumerate(decisions):
        target=goals[i//2]
        expected.append(("#### "+str(target+(bit=="0")),str(target)))
assert pairs==expected
rows=[]
if data["code"]:
    tree=ast.parse(data["code"])
    function=next(f for f in tree.body if getattr(f,"name",None)=="validate_config")
    section=[stmt for stmt in function.body if 135<=stmt.lineno<=161]
    assert len(section)==2
    block=compile(ast.Module(body=section,type_ignores=[]),"config.py","exec")
    for row in data["batches"]:
        config=NS(trainer=NS(nnodes=2,n_gpus_per_node=int(row["cards"])),
                  data=NS(train_batch_size=int(row["prompts"])),
                  actor_rollout_ref=NS(actor=NS(strategy="fsdp",use_dynamic_bsz=False),rollout=NS(n=int(row["copies"]))))
        scope=dict(config=config)
        try:
            exec(block,scope)
            rows.append("")
        except AssertionError as error:
            rows.append(str(error))
print(json.dumps(dict(summary=[[sum(x),different(x)] for x in (incident,fixed)],errors=rows)))
`;
const batches=configurations(memory);
const result=JSON.parse(execFileSync('python3',['-B','-c',script,labs,local?checkout:''],{
  input:JSON.stringify({training,batches,code:local?source('trainer/utils/config.py'):''}),encoding:'utf8',timeout:20000,
}));
assert.deepEqual(result.summary,[[31,31],[66,16]]);
if(local){
  for(const [i,error] of result.errors.entries()){
    const test=memory.run(batches[i]);
    assert.equal(!error,test.metrics[2][1]==='0 份');
    if(i===0)assert(memory.evidence.find(e=>e.id==='log').body.includes(error));
  }
  for(const t of cases)for(const item of t.evidence.filter(e=>e.kind==='源码')){
    const path=item.url.split('/verl/').at(-1).split('#')[0];
    const file=source(path);
    for(const line of item.body.split('\n').filter(s=>/^(if |assert |[a-zA-Z_]+ = |id2mean)/.test(s))){
      assert(file.includes(line),path+' '+line);
    }
  }
}
console.log('OK 独立挑战一、二 · 96 份训练日志、判分反例、静态批量约束、24 组对照'+(local?'，已核对固定版源码':''));
