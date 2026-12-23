import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {bestPlan,blocker,checkAnswers,nextTicket,report,shards,simulate,tickets} from './src/academy/missionRecovery.js';

const page=readFileSync(new URL('./src/pages/missions/recovery.jsx',import.meta.url),'utf8');
const candidate=page.match(/const reference=`([\s\S]+?)`;/)[1];
const script=new URL('./static/labs/recovery_mission.py',import.meta.url);
const py=args=>execFileSync('python3',['-B','-X','utf8',...args],{encoding:'utf8',maxBuffer:4*1024*1024});
const python=JSON.parse(py(['-c',`
import contextlib, io, json, runpy, sys
m = runpy.run_path(sys.argv[1])
with contextlib.redirect_stdout(io.StringIO()):
    if m["grade"]() != 1:
        raise ValueError("starter should fail")
    exec(sys.argv[2], m)
    m["grade"].__globals__["my_plan"] = m["my_plan"]
    if m["grade"]() != 0:
        raise ValueError("reference snippet fails")
print(json.dumps([{
    "input": t,
    "solution": m["reference"](t),
    "runs": [[m["simulate"](t, step, first) for first in range(1, t.fetched+2)]
             for step, _, _ in t.saves],
    } for t in m["CASES"]],ensure_ascii=False))
`,script.pathname,candidate]));
assert.equal(python.length,tickets.length);
const practice=tickets[0];
assert.deepEqual(bestPlan(practice),{step:10,first:41,redo:12});
assert.equal(simulate(practice,10,57).offset,16);
assert.equal(simulate(practice,10,53).offset,12);
assert.equal(simulate(practice,10,40).offset,-1);
assert.throws(()=>simulate(practice,10,0));
assert.throws(()=>simulate(practice,10,58));
assert.match(simulate(practice,11,45).error,/损坏/);
assert.match(simulate(practice,12,49).error,/提交/);
assert.equal(bestPlan({...practice,saves:practice.saves.slice(2)}),null);
assert.equal(checkAnswers(practice,[' １０ ','４１','１２']),null);
assert.match(py([script.pathname]),/第 12 步无法恢复/);
assert.match(py([script.pathname,'--step','10','--first','57']),/漏掉 16 包/);
let runs=0;
for(const ticket of tickets){
  const {id,size,done,fetched,saves}=ticket;
  const {step,first,redo}=bestPlan(ticket);
  const good=[step,first,redo];
  const data=python[id];
  assert.deepEqual(data.input,[size,done,fetched,saves.map(s=>[s.step,s.valid,s.committed])]);
  assert.deepEqual(data.solution,good);
  assert.equal(checkAnswers(ticket,good.map(String)),null);
  assert.equal(redo+first-1,size*done);
  assert.equal(nextTicket(ticket,()=>0).id,id===1?2:1);
  assert.notEqual(nextTicket(ticket,()=>0.9999).id,id);
  for(let i=0;i<3;i++)for(const bad of ['',null,'-1','1e2','0.5','1包',good[i]+1]){
    const changed=good.slice();
    changed[i]=bad;
    assert.equal(checkAnswers(ticket,changed)[0],i);
  }
  const args=report(ticket).match(/python3 recovery_mission\.py ([^\n]+)/)[1].split(' ');
  assert.deepEqual(args,['--case',String(id),'--step',String(step),'--first',String(first)]);
  assert.match(py([script.pathname,...args]),new RegExp('验收通过。没有遗漏或重复，重算 '+redo+' 包'));
  let successes=0;
  for(const [index,save] of saves.entries()){
    assert.equal(!blocker(save),save.valid===shards&&save.committed);
    for(let start=1;start<=fetched+1;start++){
      const result=simulate(ticket,save.step,start);
      const packs=data.runs[index][start-1];
      runs++;
      if(result.error){
        assert.equal(packs,null);
        assert.equal(checkAnswers(ticket,[save.step,start,0])[0],0);
        continue;
      }
      assert.deepEqual(result.packs,packs);
      const count=kind=>packs.filter(p=>p===kind).length;
      assert.equal(result.offset,count('漏掉')-count('重复'));
      assert.equal(count('已存')+count('重复'),save.step*size);
      const pass=checkAnswers(ticket,[save.step,start,count('重算')])===null;
      assert.equal(pass,save.step===step&&start===first);
      if(pass){
        assert.equal(count('重算'),redo);
        assert.equal(count('首次算'),fetched-done*size);
        assert.equal(count('漏掉')+count('重复'),0);
        successes++;
      }
    }
  }
  assert.equal(successes,1);
}
console.log('宗门任务四通过 '+runs+' 种恢复方案、八张独立工单、输入与报告、Python 对照和 11 组存档检查。');
