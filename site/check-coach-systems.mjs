import assert from 'node:assert/strict';
import {systemsGuide} from './src/academy/coach/systems.js';
import {newRound,observe} from './src/academy/coach/model.js';
import {binaryPolicy,queueRun} from './src/academy/simulate.js';
import {schedulePatches,publishSnapshot} from './src/academy/SystemLabsModel.js';

const questions=new Set();
function guide(id,state,pending=newRound(id).pending){
  const hint=systemsGuide(id,state,pending);
  assert.match(hint.key,/^[a-z]+$/);
  assert.equal(typeof hint.wrong,'boolean');
  assert.ok(hint.target);
  assert.doesNotMatch(JSON.stringify(hint),/undefined|NaN|null/);
  for(const k of ['ask','seen','clue','action','lesson'])assert.match(hint[k],/\p{Script=Han}/u);
  const {prompt,choices,correct,why}=hint.check;
  questions.add(prompt);
  assert.equal(new Set(choices).size,3);
  assert.equal(choices.length,3);
  assert.ok(choices[correct]&&why);
  if(id!=='s1')assert.equal(hint.wrong,false,'An observation is not a mistake');
  if(pending.length===2)assert.deepEqual(systemsGuide(id,state,[...pending].reverse()),hint);
  return hint;
}

const segments=['请求','测试','修改'].map((text,i)=>({text,mark:[1,0,1][i]}));
function mask(marks,call='A-1'){
  return {segments,marks,call,correct:segments.filter((s,i)=>marks[i]===s.mark).length,
    count:marks.reduce((n,m,i)=>n+(m?[3,4,2][i]:0),0)};
}
assert.equal(guide('s1',mask([])).key,'request');
assert.equal(guide('s1',mask([1])).key,'result');
assert.equal(guide('s1',mask([1,0])).key,'patch');
const mistaken=guide('s1',mask([,1]));
assert.equal(mistaken.wrong,true);
assert.match(mistaken.target,/第 2 段来源.*nth-child\(2\)/);
assert.equal(guide('s1',mask([1,0,1],'B-1')).wrong,true);
assert.equal(guide('s1',mask([1,0,1])).key,'again');
assert.match(guide('s1',mask([1,0,1]),[]).seen,/5 个词元/);
const wrong=observe(newRound('s1'),[false],[false],mask([0]),systemsGuide,'s1',true);
assert.equal(wrong.reason,'wrong');
assert.equal(observe(wrong,[false],[false],mask([1]),systemsGuide,'s1',true).hint,0);

function policy(choice,updates){
  return {choice,updates,...binaryPolicy({correct:+(choice!==2),wrong:+(choice!==0),updates})};
}
assert.equal(guide('s2',policy(0,0)).key,'updates');
assert.match(guide('s2',policy(1,20)).seen,/50\.0%/);
assert.match(guide('s2',policy(0,10),[1]).seen,/0\.871.*87\.1%/);
assert.match(guide('s2',policy(2,10),[0]).seen,/0\.871.*12\.9%/);
assert.equal(guide('s2',policy(2,7)).key,'updates');
assert.equal(guide('s2',policy(2,7),[0]).key,'normal');

function queue(arrivals,capacity,limit,seconds=10){
  const args={arrivals,capacity,limit,seconds};
  return {...args,...queueRun(args).at(-1)};
}
assert.equal(guide('s3',queue(12,8,null)).key,'arrivals');
assert.equal(guide('s3',queue(24,24,1)).key,'capacity');
assert.equal(guide('s3',queue(24,8,0)).key,'limit');
assert.match(guide('s3',queue(24,8,null)).seen,/排队 160 份/);
assert.match(guide('s3',queue(24,8,1),[]).lesson,/240.*80.*40.*120/);
assert.match(guide('s3',queue(24,8,1,1),[]).seen,/24.*8.*16.*拒收 0/);
assert.match(guide('s3',queue(1,24,1,20),[]).lesson,/来多少就能用多少/);

function timeline(card,slots=1,testing='barrier',tail=8){
  const plan={slots,testing,tail};
  const time=card=>schedulePatches({...plan,card}).finish;
  const base=time('none');
  return {...plan,card,finish:time(card),base,genGain:base-time('generate'),trainGain:base-time('train')};
}
assert.equal(guide('s4',timeline('none',4)).key,'slots');
assert.equal(guide('s4',timeline('none')).key,'generate');
for(const tail of [2,5,6,8]){
  for(const testing of ['barrier','immediate']){
    const s=timeline('train',1,testing,tail);
    const hint=guide('s4',s,[]);
    assert.ok(hint.seen.includes(s.finish+' 秒发布完'));
    assert.ok(hint.lesson.includes('给生成省 '+s.genGain+' 秒'));
    assert.ok(hint.lesson.includes(s.genGain>3?'生成更省时':s.genGain===3?'打平':'训练更省时'));
  }
}

function publish(rule,second=3,route='甲',receipt='ok'){
  return {rule,second,route,receipt,snapshot:publishSnapshot(second,rule)};
}
assert.equal(guide('s5',publish('rolling',3,null)).key,'route');
assert.equal(guide('s5',publish('rolling',2)).key,'second');
assert.match(guide('s5',publish('together',3),[0]).seen,/拦下/);
assert.match(guide('s5',publish('together',5),[0]).seen,/甲、乙可接单/);
assert.match(guide('s5',publish('rolling',3,'甲','old'),[]).lesson,/v7/);
assert.match(guide('s5',publish('rolling',3,'甲','missing'),[]).lesson,/漏记/);
assert.doesNotMatch(guide('s5',publish('together',3,'甲','old'),[]).lesson,/v7/);

// Retain the first observation through a simulator reset, in either order.
// Leaving controls unchanged on a new day must never count for a step.
for(const [id,initial,a,b] of [
  ['s2',policy(0,1),policy(0,10),policy(2,10)],
  ['s4',timeline('none',4),timeline('generate'),timeline('train')],
  ['s5',publish('rolling',3,null),publish('rolling'),publish('together')],
]){
  for(const i of [0,1]){
    const side=[a,b],on=[i===0,i===1],off=[false,false];
    const move=(r,from,to,s)=>observe(r,from,to,s,systemsGuide,id,true);
    const round=newRound(id);
    const stale=move(round,on,on,side[i]);
    assert.deepEqual(stale.pending,[0,1]);
    const first=move(round,off,on,side[i]);
    assert.deepEqual(first.pending,[1-i]);
    assert.equal(guide(id,side[i],[i]).key,'again');
    const reset=move(first,on,off,initial);
    assert.deepEqual(reset.pending,[1-i]);
    const last=move(reset,off,[...on].reverse(),side[1-i]);
    assert.deepEqual(last.pending,[]);
    assert.equal(last.peak,0);
    guide(id,side[1-i],last.pending);
  }
}

for(const total of [0,1,2,3,4]){
  const saved={total,marks:true,saved:total,n:4-total};
  const lost={total,marks:false,saved:0,n:4};
  assert.equal(guide('s6',saved).key,total?'records':'submit');
  assert.equal(guide('s6',lost).key,total?'again':'submit');
  const complete=guide('s6',lost,[]);
  assert.match(complete.seen,/重做 4 份/);
  if(total)assert.ok(complete.lesson.includes('补发 '+(4-total)+' 份'));
}
assert.equal(questions.size,6);
console.log('System coaching passed for six labs, both orders, stale goals and boundary cases.');
