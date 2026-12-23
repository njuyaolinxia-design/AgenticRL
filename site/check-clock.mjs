import assert from 'node:assert/strict';
import {
  localDay,dateLabel,intervals,readClock,logStudy,dailyStatus,resetClock,
} from './src/academy/studyClock.js';

const empty=readClock();
const today=localDay(new Date(2026,11,31,23,59,59));
assert.equal(localDay(new Date(2027,0,1)),today+1);
assert.equal(dateLabel(today),'12月31日');
assert.equal(dateLabel(today+1),'1月1日');
assert.equal(dateLabel(localDay(new Date(2024,1,28))+1),'2月29日');
const zone=process.env.TZ;
try{
  process.env.TZ='America/New_York';
  // Local midnight still advances by exactly one calendar day across DST.
  for(const [month,d,hours] of [[2,8,23],[10,1,25]]){
    const before=new Date(2026,month,d),after=new Date(2026,month,d+1);
    assert.equal((after-before)/3600000,hours);
    assert.equal(localDay(after),localDay(before)+1);
    assert.equal(localDay(new Date(+after-1)),localDay(before));
  }
  process.env.TZ='Asia/Shanghai';
  assert.equal(localDay(new Date('2026-12-31T16:00:00Z')),today+1);
}finally{
  if(zone===undefined)delete process.env.TZ;
  else process.env.TZ=zone;
}

function tryWord(clock,day,ok=true){return logStudy(clock,'terms','kv',ok,day);}
const reload=state=>readClock(JSON.parse(JSON.stringify(state)));
const review=state=>state.reviews['terms.kv'];
assert.deepEqual(intervals,[1,3,7,14,30]);
let clock=empty;
let day=today;
for(const [index,gap] of [1,3,7,14,30,30].entries()){
  clock=reload(tryWord(clock,day));
  assert.deepEqual(review(clock),{due:day+gap,stage:Math.min(index,4)});
  assert.deepEqual(tryWord(clock,day),clock);
  assert.deepEqual(review(tryWord(clock,day+gap-1)),review(clock));
  day+=gap;
}
clock=tryWord(clock,day-2,false);
assert.deepEqual(review(clock),{due:day-2,stage:0,retry:true});
assert.equal(dailyStatus(clock,day-2).count,0);
clock=tryWord(clock,day-2);
assert.deepEqual(review(clock),{due:day-1,stage:0});
clock=tryWord(clock,day+12);
assert.deepEqual(review(clock),{due:day+15,stage:1});
assert.deepEqual(empty,readClock());

function full(state,d){
  const know=logStudy(state,'quizzes','j1.1',true,d);
  const lab=logStudy(know,'labs','j2',true,d);
  return logStudy(lab,'battles','mill.0',true,d);
}
clock=empty;
for(let i=0;i<52;i++){
  clock=reload(full(clock,today+i));
  assert.deepEqual(full(clock,today+i),clock);
  assert(clock.days.length<=7);
  const status=dailyStatus(clock,today+i);
  assert.equal(status.count,3);
  assert.equal(status.streak,i+1);
  assert.equal(status.total,i+1);
}
assert.deepEqual(Object.keys(clock.reviews).sort(),['battles.mill.0','quizzes.j1.1']);
day=today+52;
clock=logStudy(clock,'labs','j2',true,day);
assert.equal(dailyStatus(clock,day).streak,52);
assert.deepEqual(dailyStatus(clock,day).week.map(d=>d.count),[3,3,3,3,3,3,1]);
assert.equal(dailyStatus(clock,day+1).streak,0);
clock=reload(full(clock,++day));
assert.equal(dailyStatus(clock,day).streak,1);
assert.equal(dailyStatus(clock,day).total,53);
assert.equal(dailyStatus(clock,day+20).count,0);
assert.equal(dailyStatus(clock,day+20).total,53);
assert(dailyStatus(clock,day+20).week.every(d=>d.count===0));

const few=resetClock(clock,'journey',day);
assert.deepEqual(Object.keys(few.reviews),['battles.mill.0']);
assert.equal(dailyStatus(few,day).total,52);
assert.equal(dailyStatus(few,day).count,1);
assert.equal(dailyStatus(full(few,day),day).total,53);
clock=tryWord(clock,day);
clock=logStudy(clock,'labs','memory',true,day);
clock=logStudy(clock,'trials','peak',true,day);
let status=dailyStatus(clock,day);
assert.equal(status.know,'quizzes.j1.1');
assert.equal(status.lab,'labs.j2');
assert.equal(status.battle,'battles.mill.0');
clock=resetClock(clock,'journey',day);
status=dailyStatus(clock,day);
assert.equal(status.know,'terms.kv');
assert.equal(status.lab,'labs.memory');
assert.equal(status.total,53);
assert.equal(dailyStatus(logStudy(empty,'trials','peak',true,day),day).battle,'trials.peak');
assert(!clock.reviews['trials.peak']);
clock=resetClock(clock,'world',day);
assert.equal(dailyStatus(clock,day).count,2);
assert.equal(dailyStatus(clock,day).total,52);
assert.deepEqual(Object.keys(clock.reviews),['terms.kv']);
assert.deepEqual(resetClock(clock,'journal',day),empty);

// Old records with no clock and corrupt fragments must not award today's goals.
for(const invalid of [null,5,'broken',{reviews:[],days:{},archive:[]},
  {reviews:{'terms.kv':{due:day,stage:-1},'battles.mill.4':{due:day,stage:1}},
   days:[null,{day:1.5,items:['terms.kv']},{day,items:['no.activity']}],
   archive:{end:day,total:5,streak:6}}]){
  assert.deepEqual(readClock(invalid),empty);
}
assert.deepEqual(logStudy(empty,'trials','peak',false,day),empty);
assert.deepEqual(logStudy(empty,'labs','memory',false,day),empty);
assert.deepEqual(logStudy(empty,'terms','unknown',true,day),empty);
assert.deepEqual(logStudy(empty,'battles','peak.8',true,day),empty);
assert.deepEqual(tryWord(empty,NaN),empty);
console.log('OK 每日三课 · 本地日期、间隔复习、订正、连续达标、分区重置和存档校验');
