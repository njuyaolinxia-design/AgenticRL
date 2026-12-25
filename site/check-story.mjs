import assert from 'node:assert/strict';
import {chapters,storyPlan,afterChapter,chapterPath,letterPath} from './src/academy/story/route.js';
import {letters} from './src/academy/story/letters.js';
import {primers,handover} from './src/academy/story/passport.js';
import {learningKey,parseLearning,recordAttempt,recordLab,resetLearning} from './src/academy/learning.js';
import {storageKey,describe,defeat,finishTrial,equip,clearWorld} from './src/academy/world/progress.js';
import {describeProgress} from './src/academy/progress.js';
import {journal} from './src/academy/journal.js';
import {cultivation} from './src/academy/cultivation.js';
import {localDay,logStudy} from './src/academy/studyClock.js';

const db=new Map();
globalThis.window={localStorage:{
  getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k),
}};
const saved=()=>parseLearning(db.get(learningKey));
const world=()=>describe(db.get(storageKey));
const plan=()=>storyPlan(saved(),world());
const today=localDay();
const review=(day=today)=>cultivation(journal(saved(),describeProgress('000000'),world()),saved(),world(),day);
const base='https://example.org/ai-infra-wendao';
const report=()=>handover(plan(),world(),base);
const letter=(id,ok,index=0,message='记录核对完毕')=>recordAttempt('letter',id,ok,{index,message});

// The eight links must still carry the chapter through query parameters
// already used to select the realm, project, station or order.
const route=[
  ['ferry','j1','/journey/1/','orders','receipt'],
  ['mill','s3','/systems/3/','engineer','distributed'],
  ['kiln','memory','/docs/advanced/memory/','orders','capacity'],
  ['gate','s5','/systems/5/','engineer','async'],
  ['lake','j5','/journey/5/','engineer','duty'],
  ['bamboo','s1','/systems/1/','project','source'],
  ['tower','s6','/systems/6/','orders','release'],
  ['peak','s4','/systems/4/','engineer','design'],
];
const work={
  orders:['order','/growth/?order=','#orders'],
  engineer:['station','/engineer/?station=','#task'],
  project:['stage','/projects/verl/?stage=','#workbench'],
};
const blank=plan();
assert.equal(blank.progress,0);
assert.equal(blank.path,'/story/?chapter=ferry');
assert.equal(blank.total,8);
assert.deepEqual(chapters.map(c=>c.id),route.map(c=>c[0]));
for(const [i,[id,lab,page,group,key]] of route.entries()){
  const row=blank.rows[i];
  const [,path,anchor]=work[group];
  assert.deepEqual([row.number,row.lab,row.work.group,row.work.key],[i+1,lab,group,key]);
  assert.equal(row.started,false);
  assert.equal(row.next.key,'lab');
  assert.deepEqual(row.steps.map(s=>s.key),['lab','battle','reply','trial','work']);
  assert.deepEqual(row.steps.map(s=>s.path),[
    page+'?mentor='+id+'#lab','/world/?realm='+id+'&mentor='+id,
    '/story/?chapter='+id+'#reply','/world/?realm='+id+'&trial=1&mentor='+id,
    path+key+'&mentor='+id+anchor,
  ]);
  assert(row.steps[3].locked);
  assert.equal(row.steps[4].locked,['kiln','tower'].includes(id));
  for(const name of ['title','scene','voice','ask','answer','close','bridge',...row.steps.map(s=>s.key)]){
    assert(letters[id][name]?.trim(),id+' missing '+name);
  }
  assert(primers[id][0]&&primers[id].slice(1).every(([label,href])=>label&&href.startsWith('/')));
}
assert.equal(afterChapter(blank,blank.rows.at(-1)).id,'ferry');
assert.equal(report().match(/^- \[ \]/gm).length,40);
assert(!report().includes('接过工坊钥匙')&&!report().includes('trial=1'));

// Earlier saves retain the actual activities. A legacy two-move relic
// grants neither a full encounter nor its exam, letter or delivery.
const oldWorld=describe(JSON.stringify({scores:{kiln:2,ferry:3}}));
const hit={attempts:1,correct:1,last:true,first:true};
const old=storyPlan({labs:{j1:true},orders:{receipt:hit}},oldWorld);
assert(oldWorld.relics.includes('kiln'));
assert.equal(old.rows[2].done,0);
assert(old.rows[2].steps[3].locked);
assert.equal(old.progress,3);
assert.equal(old.next.next.key,'reply');
assert.equal(old.replies,0);
assert.equal(old.done,0);
for(const id of ['toString','bogus','j1'])letter(id,true);
assert.equal(db.size,0);
const malformed=parseLearning(JSON.stringify({letters:{lake:{...hit,variant:3},ferry:{correct:1},unknown:hit}}));
assert.deepEqual(malformed.letters,{lake:hit});

// A failed reply is reviewable without any gaming prerequisite. Repeat
// success retains just one daily credit, and a new miss keeps the proof.
letter('gate',false,2,'重新核对放行时间');
assert.equal(plan().progress,0);
assert.equal(plan().next.id,'gate');
assert.equal(plan().next.next.key,'reply');
assert.equal(review().next.path,letterPath('gate'));
assert.equal(review().weak[0].hint,'重新核对放行时间');
assert.equal(review().goals[0].rule,'师徒回信');
assert.equal(review().today.count,0);
assert.equal(saved().letters.gate.variant,2);
letter('gate',true,2,'核对两台');
assert.equal(review().next.path,chapterPath('gate'));
assert.equal(review().today.know,'letters.gate');
assert.equal(review().weak.length,0);
assert.equal(review().due.length,0);
assert.equal(review(today+1).due[0].path,letterPath('gate'));
assert.equal(plan().progress,1);
assert(!world().relics.length&&!world().passed.length);
letter('gate',true,0,'核对完毕');
assert.equal(review().today.count,1);
const clock=logStudy(saved().clock,'letters','gate',true,today+1);
assert.deepEqual(clock.reviews['letters.gate'],{due:today+4,stage:1});
letter('gate',false,1,'重看回执');
assert.equal(saved().letters.gate.proof,'核对完毕');
assert.equal(plan().progress,1);
assert.equal(plan().next.retry.detail,'重看回执');
assert(report().includes('待订正'));
assert.equal(review().today.count,1);
resetLearning('journal');
assert.equal(plan().progress,0);

// Use the same writes as the five activities. Every step advances once.
for(const [i,[id,lab,,group,key]] of route.entries()){
  function at(offset,next){
    const current=plan();
    assert.equal(current.progress,i*5+offset);
    assert.equal(current.rows[i].done,offset);
    assert.equal(current.rows[i].next?.key,next);
    assert.equal(current.done,i+Number(offset===5));
    assert.equal(current.complete,current.progress===40);
  }
  at(0,'lab');
  recordLab(lab);
  recordLab(lab);
  at(1,'battle');
  const moves=chapters[i].region.moves.length;
  for(let n=0;n<moves-1;n++)defeat(id,n,true);
  assert.equal(finishTrial(id,3),null);
  assert(!equip(id));
  at(1,'battle');
  defeat(id,moves-1,true);
  assert(equip(id));
  assert(!plan().rows[i].steps[3].locked);
  at(2,'reply');
  letter(id,true,i%3);
  assert.equal(plan().replies,i+1);
  at(3,'trial');
  assert.equal(finishTrial(id,2).passed,false);
  at(3,'trial');
  assert(finishTrial(id,3).first);
  assert.equal(world().passed.length,i+1);
  assert(!plan().rows[i].steps[4].locked);
  at(4,'work');
  recordAttempt(work[group][0],key,false,'核对原始记录');
  assert.equal(plan().next.retry.key,'work');
  at(4,'work');
  recordAttempt(work[group][0],key,true,'完成'+id);
  at(5,undefined);
  const current=plan();
  assert.equal(afterChapter(current,current.rows[i])?.id,chapters[i+1]?.id);
}
assert.equal(plan().path,'/story/#ending');
assert.equal(world().level,'大师');
const text=report();
assert.equal(text.match(/^## /gm).length,8);
assert.equal(text.match(/^- \[x\]/gm).length,40);
assert.equal(text.match(/^我的回信/gm).length,8);
assert(!text.includes('undefined')&&!text.includes('待订正'));
for(const part of ['接过工坊钥匙','40 / 40','工程验收　完成peak','随身法宝　求证印',base+'/progress/#story',base+'/challenge/']){
  assert(text.includes(part),part);
}
for(const row of plan().rows)for(const step of row.steps)assert(text.includes(base+step.path));
letter('peak',false,1,'核对分母');
assert(plan().complete&&plan().next.retry.key==='reply');
assert.equal(plan().path,chapterPath('peak'));
letter('peak',true,1);
assert.equal(plan().path,'/story/#ending');
clearWorld();
assert.equal(plan().progress,24);
assert.equal(plan().replies,8);
assert(!plan().complete&&!report().includes('接过工坊钥匙'));
resetLearning('journal');
assert.equal(plan().progress,0);
assert.deepEqual(saved().letters,{});
delete globalThis.window;
console.log('OK 八境来信 · 八章四十步、法宝道印、旧档、回信订正和跨日复习、结局行记与重置');
