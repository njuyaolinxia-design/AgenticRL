import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {tickets,workerLimit,nextTicket,replay,bestPlan,problem,readNumber,checkAnswers,report} from './src/academy/missionQueue.js';
import {queueRun} from './src/academy/simulate.js';

assert.equal(tickets[0].start,queueRun({seconds:10,arrivals:12,capacity:8}).at(-1).pending);
assert.deepEqual([replay(tickets[0]).waiting,bestPlan(tickets[0]).used],[80,140]);
assert.deepEqual([bestPlan(tickets[0]).workers,bestPlan(tickets[0]).rate],[2,10]);
assert.equal(readNumber(' ３２ '),32);
for(const raw of ['',' ',null,'-1','1.2','０x1','12份','1e2'])assert.equal(readNumber(raw),null);
assert.throws(()=>replay(tickets[0],-1));
assert.throws(()=>replay(tickets[0],0,13));
assert.equal(bestPlan({...tickets[0],seconds:1}),null);
assert.equal(bestPlan({...tickets[0],start:0,floor:1}).workers,0);

// Compare all browser plans to the downloadable Python implementation and
// verify the reference function shown on the page against its exercise suite.
const page=readFileSync(new URL('./src/pages/missions.jsx',import.meta.url),'utf8');
const candidate=page.match(/const reference=`([\s\S]+?)`;/)[1];
const script=new URL('./static/labs/queue_mission.py',import.meta.url);
const py=(args)=>execFileSync('python3',['-B','-X','utf8',...args],{encoding:'utf8'});
const python=JSON.parse(py(['-c',`
import contextlib, io, json, runpy, sys
m = runpy.run_path(sys.argv[1])
exec(sys.argv[2], m)
m['grade'].__globals__['my_plan'] = m['my_plan']
with contextlib.redirect_stdout(io.StringIO()):
    if m['grade']() != 0:
        raise ValueError("reference snippet fails exercise suite")
print(json.dumps([{
    'optimum': m['reference'](t),
    'plans': [[m['replay'](t, w, r)
               for r in range(t.ceiling+1)]
              for w in range(m['LIMIT']+1)]
    } for t in m['CASES']]))
`,script.pathname,candidate]));
assert.equal(python.length,tickets.length);
let runs=0;
for(const ticket of tickets){
  const best=bestPlan(ticket),{id,start,pause,seconds,ceiling}=ticket;
  assert(id===0||pause===1);
  assert.deepEqual(python[id].optimum,[best.workers,best.rate]);
  assert.match(report(ticket,best),new RegExp('--case '+id+' --workers '+best.workers+' --rate '+best.rate));
  assert.notEqual(nextTicket(ticket,()=>0).id,ticket.id);
  assert.notEqual(nextTicket(ticket,()=>0.9999).id,ticket.id);
  const good=[best.workers,best.rate,best.used].map(String);
  assert.equal(checkAnswers(ticket,good),null);
  for(let i=0;i<3;i++)assert(checkAnswers(ticket,good.map((v,j)=>j===i?'':v)));
  assert(checkAnswers(ticket,[best.workers,best.rate,best.used+1]));
  let successes=0;
  for(let w=0;w<=workerLimit;w++)for(let rate=0;rate<=ceiling;rate++){
    const result=replay(ticket,w,rate);
    const rows=result.rows.map(({second,rate,trained,waiting})=>[second,rate,trained,waiting]);
    assert.deepEqual(rows,python[id].plans[w][rate]);
    assert.equal(result.used+result.waiting,start+rate*seconds);
    if(pause)assert.equal(rows[0][2],0);
    if(rate===0)assert(problem(ticket,result));
    const approved=!problem(ticket,result);
    assert.equal(!checkAnswers(ticket,[w,rate,result.used]),approved);
    successes+=Number(approved);
    runs++;
  }
  assert.equal(successes,1);
}
assert.match(py([script.pathname,'--workers','2','--rate','10']),/已训练 140 份，仍等候 0 份/);
console.log('宗门任务一通过 '+runs+' 种排队方案、八张独立工单、输入与报告、Python 对照和 11 组调度检查。');
