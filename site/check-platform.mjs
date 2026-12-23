import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {bestPlan,capacity,checkAnswers,nextTicket,report,simulate,tickets} from './src/academy/missionPlatform.js';

const py=(...args)=>execFileSync('python3',['-B','-X','utf8',...args],{encoding:'utf8',maxBuffer:4*1024*1024});
const ref=readFileSync('src/pages/missions/platform.jsx','utf8').match(/const reference=`([\s\S]+?)`;/)[1];
const script='static/labs/platform_mission.py';
const python=JSON.parse(py('-c',`
import contextlib, io, json, runpy, sys
m = runpy.run_path(sys.argv[1])
with contextlib.redirect_stdout(io.StringIO()):
    if m['grade']() != 1:
        raise RuntimeError("incorrect starter unexpectedly passed")
    exec(sys.argv[2], m)
    m['grade'].__globals__['my_plan'] = m['my_plan']
    if m['grade']():
        raise RuntimeError("reference snippet failed")
print(json.dumps([{
    'ticket': t,
    'answer': m['reference'](t),
    'runs': [m['simulate'](t, w, r, e)
             for w in range(1, t.cards)
             for r in range(1, min(t.write * w, t.judge) + 1)
             for e in range(r + 1)]
    } for t in m['CASES']]))
`,script,ref));
assert.equal(python.length,tickets.length);
const t=tickets[0];
assert.equal(simulate(t,4,11,11,false).waiting,8);
assert.equal(simulate(t,3,11,11,false).used,44);
assert.equal(simulate(t,3,11,11).waiting,1);
assert.equal(simulate(t,3,11,10).used,43);
assert.deepEqual(bestPlan(t).rows.map(r=>r.waiting),[0,0,1,0]);
assert.equal(checkAnswers(t,[' ３ ','１１','１０','４３']),null);
assert.match(py(script),/已训练 33 组，最多排队 11 组/);
assert.match(py(script,'--writers','3','--rate','11','--emergency','11'),/最后还有积压/);
assert.throws(()=>simulate(t,0,1,1));
assert.throws(()=>simulate(t,7,1,1));
assert.throws(()=>simulate(t,1,5,1));
assert.throws(()=>simulate(t,1,4,5));
assert.throws(()=>simulate(t,3,11,-1));
assert.equal(bestPlan({...t,cards:2,outage:t.rounds,limit:0}).emergency,0);
let runs=0;
for(const ticket of tickets){
  const {id,cards,write,judge,train,rounds,outage,limit}=ticket;
  const plan=bestPlan(ticket);
  const {writers,rate,emergency,used,peak}=plan;
  const inputs=[writers,rate,emergency,used];
  const data=python[id];
  assert.deepEqual(data.ticket,[cards,write,judge,train,rounds,outage,limit]);
  assert.deepEqual(data.answer,inputs.slice(0,3));
  assert.equal(checkAnswers(ticket,inputs.map(String)),null);
  assert.equal(used,rate*(rounds-1)+emergency);
  assert.notEqual(nextTicket(ticket,()=>0).id,id);
  assert.notEqual(nextTicket(ticket,()=>0.9999).id,id);
  for(let i=0;i<4;i++)for(const bad of ['',null,'-1','1e2','1.5','1组',inputs[i]+1]){
    const changed=inputs.slice();
    changed[i]=bad;
    assert.equal(checkAnswers(ticket,changed)[0],i);
  }
  const command=report(ticket).match(/python3 platform_mission.py (.+)/)[1];
  assert.equal(command,'--case '+id+' --writers '+writers+' --rate '+rate+' --emergency '+emergency);
  const stdout=py(script,...command.split(' '));
  assert.match(stdout,/验收通过/);
  assert(stdout.includes('已训练 '+used+' 组，最多排队 '+peak+' 组'));
  let index=0,accepted=0;
  for(let w=1;w<cards;w++){
    const {start}=capacity(ticket,w);
    for(let r=1;r<=start;r++)for(let e=0;e<=r;e++){
      const p=simulate(ticket,w,r,e);
      assert.deepEqual(p.rows.map(row=>[row.sent,row.slots,row.trained,row.waiting]),data.runs[index++]);
      assert.equal(p.used+p.waiting,p.issued);
      assert.equal(p.issued,r*(rounds-1)+e);
      assert.equal(p.safe,p.peak<=limit&&p.waiting===0&&r<=(cards-w)*train);
      const passed=!checkAnswers(ticket,[w,r,e,p.used]);
      if(passed){
        assert.equal(p.safe,true);
        assert.deepEqual([w,r,e,p.used],inputs);
        accepted++;
      }
      runs++;
    }
  }
  assert.equal(index,data.runs.length);
  assert.equal(accepted,1);
}
console.log('宗门任务七通过 '+runs+' 种调度方案、八张独立工单、报告复算和 11 组 Python 检查。');
