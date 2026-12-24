import assert from 'node:assert/strict';
import {curriculum} from './src/academy/curriculum.js';
import {describeProgress} from './src/academy/progress.js';
import {describe} from './src/academy/world/progress.js';
import {regions} from './src/academy/world/regions.js';
import {parseLearning} from './src/academy/learning.js';
import {stages} from './src/academy/verlProject/route.js';
import {stations} from './src/academy/engineer/route.js';
import {tickets} from './src/academy/challenge/route.js';
import {commissions,orderPlan} from './src/academy/growth/route.js';
import {buildSkills} from './src/academy/growth/skills.js';

const pass={attempts:1,correct:1,first:true,last:true};
const error={attempts:1,correct:0,first:false,last:false};
const repeat={attempts:2,correct:1,first:true,last:false,message:'检查输出'};
function view(input={},grades='000000',map={}){
  const saved=parseLearning(JSON.stringify(input));
  const world=describe(JSON.stringify(map));
  const course=curriculum(saved,describeProgress(grades),world);
  const skills=buildSkills(course,saved,orderPlan(saved,world).rows);
  const steps=skills.flatMap(s=>s.steps);
  const byId=id=>steps.find(x=>x.id===id);
  const done=steps.filter(x=>x.done).length;
  for(const skill of skills){
    assert.equal(skill.done,skill.steps.filter(s=>s.done).length);
    assert.equal(skill.total,skill.steps.length);
    assert.equal(skill.retries,skill.steps.filter(s=>s.retry).length);
  }
  return {skills,course,steps,done,byId};
}
const blank=view();
const main=blank.course.items.flatMap(area=>area.steps);
const routes={project:stages,engineer:stations,challenge:tickets,orders:commissions};
const expected=main.map(s=>s.kind+'.'+s.key);
for(const [kind,rows] of Object.entries(routes)){
  expected.push(...rows.map(t=>kind+'.'+t.id));
}
assert.equal(expected.length,80);
assert.equal(new Set(expected).size,80);
assert.equal(new Set(blank.skills.map(s=>s.id)).size,6);
assert.equal(blank.done,0);
assert.deepEqual(blank.steps.map(s=>s.id).sort(),expected.sort());
for(const s of blank.steps)assert(s.title&&s.label&&s.path.startsWith('/')&&!s.retry);
assert.equal(blank.byId('orders.capacity').locked,true);
assert.equal(blank.byId('orders.capacity').path,'/growth/?order=capacity#orders');
assert.equal(blank.byId('trials.ferry').path,'/world/?realm=ferry&battle=1&move=1');

// All four “memory” records must be independent, even when they share a topic.
for(const kind of ['labs','evidence','engineer','challenge']){
  const one=view({[kind]:{memory:['labs','evidence'].includes(kind)?true:pass}});
  assert.equal(one.done,1);
  assert(one.byId(kind+'.memory').done);
}
const old=view({labs:{j1:true},project:{source:pass}},'2100001',{scores:{kiln:2}});
assert.equal(old.done,3);
assert(!old.byId('trials.kiln').done);
assert(!old.byId('orders.capacity').done);
assert.equal(view({modules:{m99:pass},orders:{future:pass},engineer:{async:{correct:1}}}).done,0);

const completeMap={
  edition:3,scores:Object.fromEntries(regions.map(r=>[r.id,r.moves.length])),
  trials:Object.fromEntries(regions.map(r=>[r.id,{attempts:1,best:3}])),
};
const recent=view({
  modules:{m10:repeat},quizzes:{'j1.1':repeat},trials:{'ferry.4':error},
  project:{source:repeat},engineer:{memory:repeat},challenge:{signal:{...repeat,solo:true}},
  orders:{receipt:repeat,capacity:error},
},'200000',completeMap);
for(const id of ['lamps.q1','trials.ferry','project.source','engineer.memory','challenge.signal','orders.receipt']){
  const s=recent.byId(id);
  assert(s.done&&s.retry,id+' 应保留通过记录并提示订正');
}
for(const id of ['modules.m10','orders.capacity']){
  const s=recent.byId(id);
  assert(!s.done&&s.retry,id+' 应计作待订正');
}
assert.equal(recent.byId('orders.receipt').note,repeat.message);
assert(recent.byId('challenge.signal').solo);
assert.equal(recent.byId('trials.ferry').path,'/world/?realm=ferry&trial=1&focus=4');
assert.equal(recent.byId('lamps.q1').path,'/journey/1/?question=2#quiz');
assert.equal(recent.byId('modules.m10').path,'/map/#test10');
const completed={labs:{},evidence:{},modules:{}};
for(const s of main){
  if(completed[s.kind])completed[s.kind][s.key]=s.kind==='modules'?pass:true;
}
for(const [kind,rows] of Object.entries(routes))completed[kind]=Object.fromEntries(rows.map(r=>[r.id,pass]));
const full=view(completed,'222222',completeMap);
assert.equal(full.done,80);
assert(full.steps.every(s=>!s.retry&&!s.locked));
console.log('OK 六项能力、80 条唯一证据、旧档、解锁入口、重练订正和完整通关');
