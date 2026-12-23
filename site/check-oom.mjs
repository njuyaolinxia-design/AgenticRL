import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {tickets,stages,portions,bestPlan,problem,simulate,checkAnswers,report,nextTicket} from './src/academy/missionOom.js';

const [practice]=tickets;
assert.equal(simulate(practice,0,4,1).total,126);
assert.equal(simulate(practice,3,4,1).total,28);
assert.equal(simulate(practice,3,2,1).batch,16);
assert.equal(problem(practice,simulate(practice,3,2,1))[0],2);
assert.equal(problem(practice,simulate(practice,3,1,4))[0],1);
assert.equal(bestPlan(practice).total,22);
assert.equal(bestPlan({...practice,capacity:1}),null);
assert.equal(bestPlan({...practice,target:10}),null);
assert.equal(bestPlan(tickets[3]).left,0);
assert.throws(()=>simulate(practice,0,0,2));
assert.throws(()=>simulate(practice,4,1,2));
assert.throws(()=>simulate(practice,0,1,0));
assert.equal(checkAnswers(practice,['３',' ２','２','２２．０']),null);
for(let index=0;index<4;index++){
  for(const bad of ['',' ','1e1',null,'-1','2份','0x2','1.22']){
    const answers=[3,2,2,22];
    answers[index]=bad;
    assert.equal(checkAnswers(practice,answers)[0],index);
  }
}
const ref=readFileSync('src/pages/missions/oom.jsx','utf8').match(/const reference=`([\s\S]+?)`;/)[1];
const script='static/labs/oom_mission.py';
const py=(...args)=>execFileSync('python3',['-B','-X','utf8',...args],{encoding:'utf8'});
const starter=spawnSync('python3',['-B',script,'--check'],{encoding:'utf8'});
assert.equal(starter.status,1);
assert.match(starter.stdout,/0 \/ 10 组/);
const python=JSON.parse(py('-c',`
import contextlib, io, json, runpy, sys
m = runpy.run_path(sys.argv[1])
exec(sys.argv[2], m)
m['grade'].__globals__['my_plan'] = m['my_plan']
with contextlib.redirect_stdout(io.StringIO()):
    if m['grade']() != 0:
        raise ValueError("reference snippet fails exercise suite")
print(json.dumps([{
    'best': m['reference'](case),
    'gb': [[m['memory_gb'](case, stage, k) for k in [1,2,4,8]]
            for stage in range(4)]
    } for case in m['CASES']]))
`,script,ref));
assert.equal(python.length,tickets.length);
let runs=0;
for(const t of tickets){
  const plan=bestPlan(t);
  const {stage,micro,accumulation,total}=plan;
  assert.deepEqual([stage,micro,accumulation],python[t.id].best);
  assert.equal(plan.batch,t.target);
  assert.equal(plan.left,t.capacity-total);
  for(const random of [0,0.5,0.99999]){
    const candidate=nextTicket(t,()=>random);
    assert(candidate.id>0&&candidate.id!==t.id);
  }
  const command=report(t,plan).split('python3 oom_mission.py ')[1].split('\n')[0];
  const stdout=py(script,...command.split(' '));
  assert(stdout.includes('单卡合计 '+total+' GB\n有效批量 '+t.target+' 份'));
  assert(stdout.includes('验收通过'));
  let passed=0;
  for(const s of stages)for(const [index,m] of portions.entries())for(let rounds=1;rounds<=8;rounds++){
    const p=simulate(t,s,m,rounds);
    assert.equal(p.total,python[t.id].gb[s][index]);
    const allowed=s===stage&&m===micro&&rounds===accumulation;
    assert.equal(!problem(t,p),allowed);
    assert.equal(!checkAnswers(t,[s,m,rounds,p.total]),allowed);
    assert(checkAnswers(t,[s,m,rounds,p.total+1]));
    passed+=Number(allowed);
    runs++;
  }
  assert.equal(passed,1);
}
console.log('宗门任务二通过 '+runs+' 种训练配置、五张独立工单、报告复现与 10 组 Python 检查。');
