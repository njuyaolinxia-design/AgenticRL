import assert from 'node:assert/strict';
import {mainQuest,lessonTarget} from './src/academy/mainQuest.js';
import {describeProgress} from './src/academy/progress.js';
import {parseLearning} from './src/academy/learning.js';
import {describe} from './src/academy/world/progress.js';
import {regions} from './src/academy/world/regions.js';

// Advance one real kind of receipt at a time. It must be possible to get
// from a blank profile to the last report without a separate quest save.
const saved=parseLearning('');
const map={edition:3,scores:{},trials:{}};
const lamps=[0,0,0,0,0,0];
const state=()=>({saved,course:describeProgress(lamps.join('')),world:describe(JSON.stringify(map))});
const next=()=>mainQuest(state());
const mark={correct:1,attempts:1,first:true,last:true};
const missed={correct:0,attempts:1,first:false,last:false};
const order=[];
let moves=0;
function expect(kind,id){
  const task=next();
  assert.equal(task.kind,kind,task.path);
  assert.equal(task.id,id,task.path);
  assert(task.action&&task.hint&&task.title&&task.path.startsWith('/'));
  return task.path;
}
function lamp(id){
  assert.equal(expect('lesson',id),'/journey/'+id+'/');
  saved.labs['j'+id]=true;
  assert.equal(expect('lesson',id),'/journey/'+id+'/#quiz');
  saved.quizzes['j'+id+'.0']=missed;
  assert.match(next().action,/重试/);
  saved.quizzes['j'+id+'.0']=mark;
  lamps[id-1]=1;
  assert.match(next().action,/第 2 题/);
  lamps[id-1]=2;
  saved.quizzes['j'+id+'.1']=mark;
  order.push('j'+id);
}
function encounter(region){
  for(let i=0;i<region.moves.length;i++){
    const path=expect('battle',region.id);
    assert.equal(path,'/world/?realm='+region.id+'&battle=1&move='+(i+1));
    saved.battles[region.id+'.'+i]=missed;
    assert.equal(next().path,path);
    assert.match(next().action,/重试/);
    saved.battles[region.id+'.'+i]=mark;
    map.scores[region.id]=i+1;
    moves++;
  }
  order.push(region.id);
}
function exam(id){
  const path=expect('trial',id);
  assert.equal(path,'/world/?realm='+id+'&trial=1');
  map.trials[id]={attempts:1,best:2};
  saved.trials[id+'.4']=missed;
  assert.equal(next().path,path+'&focus=4');
  saved.trials[id+'.4']=mark;
  assert.equal(next().path,path);
  map.trials[id]={attempts:2,best:3};
  order.push('trial-'+id);
}
lamp(1);
const optional=state();
const detour=mainQuest({...optional,course:describeProgress('2000002')});
assert.equal(detour.kind,'battle','reading the second lesson should not earn a win');
assert.equal(mainQuest({...optional,course:describeProgress('210000')}).path,'/journey/2/#quiz');
assert.equal(mainQuest({...optional,course:describeProgress('222222')}).path,'/systems/1/');
assert(!lessonTarget(1,describeProgress('000000'),saved).quiz);
encounter(regions[0]);
for(const n of [2,3,4])lamp(n);
exam('ferry');
for(const n of [5,6])lamp(n);
for(const region of regions.slice(1)){
  while(next().kind==='lab'){
    const {id,path}=next();
    assert(!saved.labs[id]);
    assert.match(path,/^\/(systems\/\d\/|docs\/advanced\/[a-z]+\/#lab)$/);
    order.push(id);
    saved.labs[id]=true;
  }
  encounter(region);
  exam(region.id);
}
assert.deepEqual(order.filter(id=>!id.startsWith('trial-')),[
  'j1','ferry','j2','j3','j4','j5','j6','s1','s2','s3','mill',
  's4','memory','hardware','parallel','inference','kiln','s5','gate','lake','bamboo','s6','tower','peak',
]);
assert.equal(moves,26);
for(const [kind,group,ids,hash] of [
  ['project','project',['source','repair','speed','build'],'#workbench'],
  ['handoff','handoffs',['verl'],'#handoff'],
  ['engineer','engineer',['duty','memory','distributed','async','design'],'#task'],
  ['challenge','challenge',['signal','memory','stream','restore'],'#board'],
]){
  for(const id of ids){
    const path=expect(kind,id);
    assert(path.endsWith(hash));
    saved[group][id]=missed;
    assert.equal(next().path,path);
    saved[group][id]=mark;
  }
}
assert.equal(expect('finish','review'),'/challenge/#review');
const inherited=describe(JSON.stringify({scores:{...map.scores,kiln:2},edition:3,inherited:['kiln'],trials:map.trials}));
assert.equal(mainQuest({...state(),world:inherited}).path,'/world/?realm=kiln&battle=1&move=3');
console.log('OK 主线 · 六关、26 招、八次突破、10 个实操实验、verl 交付、五站和四案，支持续学与旧印补练');
