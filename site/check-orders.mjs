import assert from 'node:assert/strict';
import {commissions,orderForRelic} from './src/academy/growth/route.js';
import {route} from './src/academy/world/regions.js';
import {sets,judges,ledger,dispatch,outage} from './src/academy/growth/orders.js';

const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const source=JSON.stringify(sets);
let checked=0;
function check(grade,shouldPass){
  checked++;
  assert.equal(grade.ok,shouldPass,grade.message);
  assert(!grade.incomplete);
  assert(grade.message.length>0&&grade.message.length<=120,grade.message);
  return grade.ok;
}
assert.deepEqual(commissions.map(x=>x.id),Object.keys(sets));
const relics=commissions.flatMap(x=>Object.keys(x.tools));
assert.deepEqual([...relics].sort(),[...route].sort());
for(const r of relics)assert(orderForRelic(r));
for(const [id,list] of Object.entries(sets)){
  assert.equal(list.length,3);
  for(const s of list)assert(judges[id](s,{}).incomplete);
}
for(const s of sets.receipt){
  const duplicate=s.arrivals.findIndex((n,i)=>s.arrivals.indexOf(n)<i)+1;
  const absent=range(0,3).filter(i=>!s.arrivals.includes(i));
  assert.equal(absent.length,1);
  const missing=absent[0]+s.first;
  const total=s.scores.reduce((n,m)=>n+m,0);
  let wins=0;
  for(const row of range(1,4))for(const fetch of range(s.first,s.first+3)){
    const d={row,fetch};
    const {entries,orders}=ledger(s,d);
    assert.equal(entries.length,4);
    assert.equal(orders.reduce((v,r)=>v+r.count,0),4);
    for(const sum of range(0,4)){
      const answer=judges.receipt(s,{...d,sum:String(sum)});
      wins+=Number(check(answer,row===duplicate&&fetch===missing&&sum===total));
    }
  }
  assert.equal(wins,1);
  for(const sum of ['',null,undefined,NaN,'-1','0.0','2e0','4份',5]){
    assert(judges.receipt(s,{row:duplicate,fetch:missing,sum}).incomplete);
  }
  assert(judges.receipt(s,{row:duplicate,fetch:missing,sum:String.fromCodePoint(0xff10+total)}).ok);
}
for(const s of sets.capacity){
  let wins=0;
  for(const workers of range(1,8))for(const input of range(1,8)){
    const config={workers,input};
    const run=dispatch(s,config);
    const safe=s.base+s.per*workers<s.card;
    const received=safe?s.seconds*input:0;
    const final=safe?Math.max(0,s.backlog+(input-workers)*s.seconds):s.backlog;
    assert.equal(run.received,received);
    assert.equal(run.waiting,final);
    assert.equal(run.rows.length,safe?s.seconds:0);
    for(const {sec,after,before,processed} of run.rows){
      assert.equal(after,Math.max(0,s.backlog+(input-workers)*sec));
      assert.equal(after,before+input-processed);
      assert(processed<=workers);
    }
    wins+=Number(check(judges.capacity(s,config),safe&&received>=s.minimum&&!final));
  }
  assert.equal(wins,1);
  for(const bad of [0,9,0.5,NaN,'2',null]){
    assert.equal(dispatch(s,{workers:bad,input:2}),null);
    assert(judges.capacity(s,{workers:2,input:bad}).incomplete);
  }
}
for(const s of sets.release){
  const start=Math.max(...s.ready);
  const last=Math.max(...s.commits.filter(n=>s.files[n-1]===2));
  let wins=0;
  for(const second of range(1,6)){
    const run=outage(s,second);
    assert.equal(run.compatible,second>=start);
    for(const batch of range(1,3))for(const first of range(1,s.first+s.size*3+1)){
      const d={second,batch,cut:true,first};
      wins+=Number(check(judges.release(s,d),second===start&&batch===last&&first===s.first+s.size*last));
    }
  }
  assert.equal(wins,1);
  assert(judges.release(s,{second:start,batch:last,first:s.first+s.size*last}).incomplete);
  for(const bad of [NaN,1.1,0,7,'4'])assert.equal(outage(s,bad),null);
  for(const first of ['',null,0,'2.0',1000]){
    assert(judges.release(s,{second:start,batch:last,cut:true,first}).incomplete);
  }
}
assert.equal(JSON.stringify(sets),source);
console.log('OK 实战委托 · 八印对应、九组题、'+checked+' 次回信、显存、切换与断电交叉验算');
