import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {normalize,sample,at,train,rules,contribution,tickets,solution,nextTicket,report,checkAnswers,readValue} from './src/academy/missionGrpo.js';

const close=(a,b,eps=1e-10)=>assert(Math.abs(a-b)<=eps,a+' vs '+b);
const four=sample();
assert.deepEqual(four.answers,[7,7,9,9]);
assert.deepEqual(four.scores,[1,1,0,0]);
assert.deepEqual(four.advantages,[1,1,-1,-1]);
assert.throws(()=>normalize([1,1,0,null]));
assert.throws(()=>normalize([1,0,0]));
assert.deepEqual(normalize([0,0,0,0]).advantages,[0,0,0,0]);
assert.equal(at(four,0).gradient,0.5);
assert.equal(train(1)[0].updates[2].gradient,0);
assert.equal(train(1)[0].updates[2].after,train(1)[0].updates[1].after);
assert.throws(()=>train(1,0));
assert.throws(()=>train(21));
assert.throws(()=>train(1,1,'wrong'));
for(const [r,a,v] of [[1.4,1,1.2],[1.4,-1,-1.4],[0.6,1,0.6],[0.6,-1,-0.8],[1,0,0]]){
  close(contribution(r,a).term,v);
}
// Compare the actual clipped objective to its analytic gradient away from kinks.
let slopeChecks=0;
for(const rule of Object.keys(rules))for(const old of [-1,0,1]){
  const group=sample(old,1,rule);
  for(const z of [-1.2,-0.3,0,0.22,0.6,1.7]){
    const d=1e-5;
    const actual=(at(group,z+d).objective-at(group,z-d).objective)/(2*d);
    close(at(group,z).gradient,actual,1e-7);
    slopeChecks++;
  }
}
for(const value of ['',' ',null,undefined,'1/2','1%','--1','1e0','NaN','0x1','+','-0.3.0'])assert.equal(readValue(value),null);
for(const v of ['−1.2','-1,2','－１．２'])assert.equal(readValue(v),-1.2);
assert.equal(readValue('.8'),0.8);

const script='static/labs/grpo_mission.py';
const starter=spawnSync('python3',['-B',script,'--check'],{encoding:'utf8'});
assert.equal(starter.status,1);
assert.match(starter.stdout,/已通过 2 \/ 12 组/);
const py=(...args)=>execFileSync('python3',['-B','-X','utf8',...args],{encoding:'utf8'});
const reference=readFileSync('src/pages/missions/grpo.jsx','utf8').match(/const reference=`([\s\S]+?)`;/)[1];
const python=JSON.parse(py('-c',`
import contextlib, io, json, runpy, sys
m = runpy.run_path(sys.argv[1])
exec(sys.argv[2],m)
for name in ['my_advantages','my_term']:
    m['train'].__globals__[name] = m[name]
with contextlib.redirect_stdout(io.StringIO()):
    if m['grade']() != 0:
        raise ValueError("exercise solution failed")
out = dict(cases=m['CASES'], answers=[m['evaluate'](*case) for case in m['CASES']])
for rule in ('honest','reverse','flat'):
    out[rule] = []
    for n in range(1,6):
        trace = m['train'](20,n,rule)
        learner = m['train'](20,n,rule,True)
        for a,b in zip(trace,learner):
            assert a['answers'] == b['answers']
            assert abs(a['after']-b['after'])<1e-7
        out[rule].append(trace)
print(json.dumps(out))
`,script,reference));
let batches=0;
for(const rule of Object.keys(rules)){
  for(let steps=1;steps<=5;steps++){
    const history=train(20,steps,rule);
    for(const [i,b] of history.entries()){
      const ref=python[rule][steps-1][i];
      assert.deepEqual(b.answers,ref.answers);
      assert.deepEqual(b.scores,ref.scores);
      close(b.before,ref.before);
      close(b.after,ref.after);
      close(b.before,i?history[i-1].after:0.5);
      close(b.advantages.reduce((a,b)=>a+b,0),0);
      if(rule==='flat')assert.equal(b.after,0.5);
      if(rule==='honest')assert(b.after>=b.before);
      if(rule==='reverse')assert(b.after<=b.before);
      b.updates.forEach((update,j)=>close(update.gradient,ref.gradients[j]));
      batches++;
    }
  }
}
assert.equal(python.cases.length,tickets.length);
for(const t of tickets){
  const good=solution(t).values;
  assert.deepEqual([t.scores,t.old,t.now],python.cases[t.id-1]);
  assert.deepEqual(good,python.answers[t.id-1]);
  assert.equal(checkAnswers(t,good.map(String)),null);
  for(let i=0;i<4;i++)for(const bad of [good[i]+1,undefined,'','-']){
    assert.equal(checkAnswers(t,good.map((v,j)=>j===i?bad:v))[0],i);
  }
  for(const f of [0,0.99999])assert.notEqual(nextTicket(t,()=>f).id,t.id);
  const args=report(t).match(/python3 grpo_mission.py (.+)/)[1];
  assert.equal(args,'--ticket '+t.id);
  assert(py(script,...args.split(' ')).includes('目标贡献 '+good[3]+'。'));
}
console.log('宗门任务五通过 '+batches+' 组训练对照、'+slopeChecks+' 次梯度核对、8 张工单和 12 组 Python 检查。');
