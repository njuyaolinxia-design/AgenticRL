import assert from 'node:assert/strict';
import {concept,curriculum,modules,prerequisites,stationOf,syllabus} from './src/academy/curriculum.js';
import {labCatalog} from './src/academy/labCatalog.js';
import {missions} from './src/academy/missions.js';
import {parseLearning} from './src/academy/learning.js';
import {describeProgress} from './src/academy/progress.js';
import {describe} from './src/academy/world/progress.js';
import {regions,trialPath} from './src/academy/world/regions.js';

const ids=list=>list.map(item=>item.id);
const numbers=n=>Array.from({length:n},(_,i)=>i+1);
const order=syllabus.flatMap(s=>s.modules);
assert.deepEqual(ids(syllabus),ids(regions));
assert.deepEqual(ids(modules).sort((a,b)=>a-b),numbers(22));
assert.deepEqual([...order].sort((a,b)=>a-b),numbers(22),'每个模块只归属一境');

// Compute the closure in a single forward pass, independently of prerequisites().
const ancestors=new Map();
for(const n of order){
  const required=new Set();
  for(const parent of concept(n).needs){
    assert(ancestors.has(parent),'模块 '+n+' 之前须有先修模块 '+parent);
    required.add(parent);
    for(const earlier of ancestors.get(parent))required.add(earlier);
  }
  ancestors.set(n,required);
  assert.deepEqual(prerequisites(n),order.filter(id=>required.has(id)),'模块 '+n+' 的先修路径应完整、有序、无重复');
  assert(stationOf(n).modules.includes(n));
}

// Use the same three save readers as the site. A journal answer alone cannot
// light a lantern or pass a trial. A lab and an assessment both use "memory".
const hit={attempts:1,correct:1,first:true,last:true};
const pass={attempts:1,best:3};
function read({journal={},grades='000000',scores={},trials={}}={}){
  return curriculum(parseLearning(JSON.stringify(journal)),describeProgress(grades),
    describe(JSON.stringify({edition:3,scores,trials})));
}
const blank=read();
const steps=blank.items.flatMap(s=>s.steps);
const token=x=>x.kind+'/'+x.key;
const catalogs={
  lamps:numbers(6).map(n=>'q'+n),
  labs:ids(labCatalog),
  modules:numbers(22).map(n=>'m'+n),
  evidence:['python','math','memory','receipts',...ids(missions)],
  trials:ids(regions),
};
assert.equal(blank.total,64);
assert.equal(blank.done,0);
assert.equal(blank.complete,0);
assert.deepEqual(blank.retries,[]);
assert.equal(blank.recommended.id,'ferry');
assert.equal(blank.recommended.next.path,'/journey/1/');
assert.deepEqual(blank.items.map(s=>s.status),['current',...Array(7).fill('open')]);
assert.deepEqual(blank.counts.map(c=>[c.kind,c.total,c.done]),
  Object.entries(catalogs).map(([kind,keys])=>[kind,keys.length,0]));
for(const [kind,keys] of Object.entries(catalogs)){
  assert.deepEqual(steps.filter(x=>x.kind===kind).map(x=>x.key).sort(),[...keys].sort(),kind+' 缺失或重复');
}
for(const item of blank.items){
  assert(item.steps.every(s=>s.title&&s.path.startsWith('/')),item.id+' 缺少标题或站内链接');
  assert.equal(item.steps.at(-1).path,'/world/?realm='+item.id+'&battle=1&move=1');
  assert(catalogs.labs.includes(item.lab));
}
assert.equal(read({grades:'1111115',journal:{quizzes:{q1:hit},trials:{'ferry.1':hit},
  battles:{'ferry.1':hit},labs:{other:true},modules:{m23:hit}}}).done,0);

for(const {id,moves} of regions){
  const battle=(score,trial)=>read({scores:{[id]:score},trials:{[id]:trial}});
  const target=state=>state.items.find(s=>s.id===id).steps.at(-1);
  for(let score=1;score<moves.length;score++){
    const partial=battle(score,pass);
    assert.equal(partial.done,0,'未打完不能凭旧考核记录通关');
    assert.equal(target(partial).path,'/world/?realm='+id+'&battle=1&move='+(score+1));
  }
  for(const trial of [undefined,{attempts:2,best:2}]){
    const unlocked=battle(moves.length,trial);
    assert.equal(unlocked.done,0,'解锁考核不等于通过');
    assert.equal(target(unlocked).path,trialPath(id));
  }
}

// Activate each achievement alone, then walk the whole route in order.
function earn(state,{kind,key}){
  if(kind==='lamps')state.grades[Number(key.slice(1))-1]=2;
  else if(kind==='trials'){
    state.scores[key]=regions.find(r=>r.id===key).moves.length;
    state.trials[key]=pass;
  }else state.journal[kind][key]=kind==='modules'?hit:true;
}
const fresh=()=>({grades:Array(6).fill(0),journal:{modules:{},labs:{},evidence:{}},scores:{},trials:{}});
const view=state=>read({...state,grades:state.grades.join('')});
const walk=fresh();
for(const [index,step] of steps.entries()){
  const single=fresh();
  earn(single,step);
  assert.deepEqual(view(single).items.flatMap(s=>s.steps).filter(x=>x.done).map(token),[token(step)]);
  const current=view(walk);
  assert.equal(current.done,index);
  assert.equal(token(current.recommended.next),token(step));
  assert.equal(current.complete,current.recommended.number-1);
  earn(walk,step);
}
const full=view(walk);
assert.equal(full.done,64);
assert.equal(full.complete,8);
assert(!full.recommended);
assert(full.counts.every(c=>c.done===c.total));
assert(full.items.every(s=>s.status==='done'&&!s.next&&s.done===s.total));

// A later wrong answer takes priority over fresh work, including in another
// realm. Correcting it must remove the retry and resume the original route.
const missed={attempts:2,correct:1,first:true,last:false};
const progress=fresh();
earn(progress,steps[0]);
assert.equal(view(progress).recommended.next.path,'/journey/1/#quiz');
progress.journal.modules.m22=missed;
const retry=view(progress);
assert.equal(retry.recommended.id,'peak');
assert.equal(retry.recommended.status,'retry');
assert.equal(retry.recommended.next.path,'/map/#test22');
assert.deepEqual(retry.retries.map(token),['modules/m22']);
assert.equal(retry.done,1);
progress.journal.modules.m22={...missed,attempts:3,correct:2,last:true};
const corrected=view(progress);
assert.equal(corrected.recommended.id,'ferry');
assert.equal(corrected.done,2);
assert.deepEqual(corrected.retries,[]);
walk.journal.modules.m22=missed;
assert.equal(view(walk).done,63);
assert.equal(view(walk).complete,7);
console.log('八境课程通过 22 个模块的先修路径、64 项独立计分、逐项推荐、错题补练与突破考核核对。');
