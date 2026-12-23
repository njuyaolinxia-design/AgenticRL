import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {tickets,nextTicket,initialRepair,repair,solution,audit,checkAnswers,report} from './src/academy/missionWeights.js';

assert.deepEqual(solution(tickets[0]),{machine:2,keep:[1,4]});
assert.deepEqual(audit({target:2,limit:2,versions:[0,1,2,3,null]}).map(r=>r.accepted),[true,true,true,false,false]);
assert.deepEqual(initialRepair,repair(repair(initialRepair,'pause'),'reset'));
assert.throws(()=>repair(initialRepair,'bogus'));

// Only one four-action sequence should be able to reopen safely.
let paths=0;
function explore(state,depth){
  assert(!state.verified||state.loaded);
  assert(!state.loaded||state.verified||state.isolated);
  if(depth===4){
    if(!state.isolated&&state.verified)paths++;
    return;
  }
  for(const action of ['pause','test','load','resume']){
    const result=repair(state,action);
    if(result.loaded&&!state.loaded)assert(state.isolated&&action==='load');
    if(result.verified&&!state.verified)assert(state.loaded&&action==='test');
    if(state.isolated&&!result.isolated)assert(state.verified&&action==='resume');
    explore(result,depth+1);
  }
}
explore(initialRepair,0);
assert.equal(paths,1);
assert.equal(['pause','load','test','resume'].reduce(repair,initialRepair).isolated,false);

// Execute the reference shown on the page and compare both versions of the exercises.
const page=readFileSync(new URL('./src/pages/missions/weights.jsx',import.meta.url),'utf8');
const snippet=page.match(/const reference=`([\s\S]+?)`;/)[1];
const script=new URL('./static/labs/weights_mission.py',import.meta.url);
const py=(...args)=>execFileSync('python3',['-B','-X','utf8',...args],{encoding:'utf8'});
const results=JSON.parse(py('-c',`
import contextlib, io, json, runpy, sys
m = runpy.run_path(sys.argv[1])
exec(sys.argv[2], m)
m['grade'].__globals__['my_plan'] = m['my_plan']
with contextlib.redirect_stdout(io.StringIO()):
    if m['grade']():
        raise ValueError("exercise snippet failed")
print(json.dumps([[t, m['reference'](t)] for t in m['CASES']]))
`,script.pathname,snippet));
assert.equal(results.length,tickets.length);

let runs=0;
for(const ticket of tickets){
  const {id,target,limit,probes,versions}=ticket;
  assert.equal(probes.filter(v=>v!==target).length,1);
  const {machine,keep}=solution(ticket);
  assert.deepEqual(results[id],[[target,limit,probes,versions],[machine,keep]]);
  assert.notEqual(nextTicket(ticket,()=>0).id,id);
  assert.notEqual(nextTicket(ticket,()=>0.9999).id,id);
  assert.equal(checkAnswers(ticket,machine,[...keep].reverse()),null);
  for(const bad of [null,-1,0,4,1.5])assert.equal(checkAnswers(ticket,bad,keep)[0],'machine');
  for(const bad of [0,6,1.5,'2',null,keep[0]])assert.equal(checkAnswers(ticket,machine,[...keep,bad])[0],'keep');
  let correct=0;
  for(let test=1;test<=3;test++)for(let mask=0;mask<2**versions.length;mask++){
    const selected=versions.map((_,i)=>i+1).filter(i=>mask&(1<<(i-1)));
    const issue=checkAnswers(ticket,test,selected);
    if(!issue)correct++;
    else assert.equal(issue[0],test===machine?'keep':'machine');
    runs++;
  }
  assert.equal(correct,1);
  const command=report(ticket).match(/python3 weights_mission.py (.+)/)[1];
  assert.equal(command,'--case '+id+' --machine '+machine+' --keep '+keep.join(' '));
  assert.match(py(script.pathname,...command.split(' ')),/验收通过/);
}
console.log('宗门任务三通过换版顺序、'+runs+' 种版本判断、报告复现、Python 对照及 11 组自测。');
