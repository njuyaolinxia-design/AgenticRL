import assert from 'node:assert/strict';
import {learningKey,parseLearning,recordAttempt,recordLab,resetLearning} from './src/academy/learning.js';
import {describe} from './src/academy/world/progress.js';
import {describeProgress} from './src/academy/progress.js';
import {localDay} from './src/academy/studyClock.js';
import {advise,itinerary} from './src/academy/tutor/advisor.js';
import {courses} from './src/academy/tutor/catalog.js';
import {opening,intent,correction,special} from './src/academy/tutor/coaching.js';
import {calculate} from './src/academy/tutor/arithmetic.js';
const db=new Map();
globalThis.window={localStorage:{
  getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)
}};
const read=()=>parseLearning(db.get(learningKey));
const today=localDay();
const plan=(query='',day=today)=>advise({course:describeProgress('000000'),saved:read(),world:describe('')},day,new URLSearchParams(query));
const first=plan();
assert.equal(first.row.id,'ferry');
assert.equal(first.level,1);
assert.equal(plan('realm=invalid&focus=__proto__&exercise=toString').row.id,'ferry');
assert.equal(first.story.progress,0);
assert.equal(itinerary(first,5)[0].path,'/journey/1/?mentor=ferry#lab');
assert.equal(itinerary(first,15).length,3);
assert(itinerary(first,30).length>3);
assert.equal(courses.length,24);
for(const t of courses){
  const a=plan('exercise='+t.id);
  assert.equal(a.row.id,t.topic);
  assert.equal(a.level,t.level);
  recordAttempt('drill',t.id,false,{seed:2150,message:'检查编号'});
  assert.equal(read().drills[t.id].seed,2150);
  assert.equal(plan().today.count,0);
  assert.equal(plan().weak[0].id,t.id);
  assert.equal(plan().training.next.path,t.path);
  assert.equal(plan().training.strand.realm,t.topic);
  assert.equal(plan().level,t.level);
  recordAttempt('drill',t.id,true,{seed:2150,message:'编号一致'});
  assert.equal(read().drills[t.id].first,false);
  assert.equal(plan().weak.length,0);
  assert.equal(plan().completed.length,1);
  assert.equal(plan().story.progress,0);
  assert.equal(plan().today.know,'drills.'+t.id);
  assert.equal(plan('',today+1).recall[0].id,t.id);
  assert.equal(plan('realm='+t.topic).level,t.level===1?2:3);
  resetLearning('journal');
}
recordAttempt('drill','ferry.0',true);
recordAttempt('drill','toString',true);
assert.equal(db.has(learningKey),false);
recordAttempt('quiz','j1.0',false,{choice:0});
assert.match(opening(plan()).text,/你上次选了「发现右边水浅」/);
assert.match(special('mistake',plan(),15).text,/观察/);
assert.equal(itinerary(plan(),15)[0].path,'/journey/1/?question=1#quiz');
recordAttempt('term','kv',false);
recordAttempt('term','kv',false);
assert.equal(plan().row.id,'kiln');
assert(!correction(plan().weak[0]).includes('你上次选了'));
assert.equal(plan('focus=quizzes.j1.0').row.id,'ferry');
assert.equal(plan('realm=lake').row.id,'lake');
recordAttempt('term','kv',true);
recordAttempt('quiz','j1.0',true);
assert.equal(read().quizzes['j1.0'].choice,undefined);
recordLab('j1');
assert.equal(plan().story.progress,1);
assert.equal(plan().today.count,2);
resetLearning('journal');
assert.equal(plan().completed.length,0);
for(const [q,type] of [['我错在哪','mistake'],['再来一道题','exercise'],['今天先学什么','plan'],['我学到哪了','status'],['师父你好','help'],['输出有问题，verl 报错','lesson']])assert.equal(intent(q),type);
for(const [text,expect] of [
  ['1、0、1、1 的均分是多少','0.75'],['v12 比 v9 落后几版','相隔 12 − 9 = 3'],
  ['写完80份，退回20份，共用10秒，每秒能用几份','60 ÷ 10 = 6'],
  ['旧值4目标2学习率0.5','新估计 = 4 + (-1) = 3'],
  ['每页16个词元，缓存2049个词元，占几页','需要 129 页']
])assert(calculate(text)?.text.includes(expect),text);
for(const text of ['0、1、1 还有一份超时，均分呢','v9和v8比v6落后几版','用了0秒完成4份，有效吞吐','每页0个词元，缓存2个词元，占几页','旧值4目标2学习率2'])assert(!calculate(text),text);
console.log('OK 师父安排 · 错选依据、跨境优先级、三阶 24 项、每日任务、跨日复习、清空、数字问答');
