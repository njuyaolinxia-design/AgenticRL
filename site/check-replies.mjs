import assert from 'node:assert/strict';
import {choose,letters,hints,normalizeVariant,grade,readNumber,versionsAt} from './src/academy/story/puzzles.js';
import {route} from './src/academy/world/regions.js';

// Independent expected answers, including a draining queue and a perfectly
// aligned rollout pair. Card numbers are in displayed order and start at 1.
const expected={
  ferry:[[[2,3,1]],[[3,1,2]],[[1,3,2]]],
  mill:[[[],10],[[],7],[[],0]],
  kiln:[[[],4],[[],5],[[],3]],
  gate:[[[5]],[[4]],[[3]]],
  lake:[[[3],.75],[[1],.5],[[4],.25]],
  bamboo:[[[3,1]],[[1,2]],[[2,3]]],
  tower:[[[1,4],2],[[2],3],[[1,2,3],1]],
  peak:[[[2],5],[[1],6],[[2],7]],
};
const first=[1,2,3,4];
const permute=(list,depth)=>!depth?[[]]:list.flatMap(a=>permute(list.filter(x=>x!==a),depth-1).map(t=>[a,...t]));
const choices={
  ferry:permute([1,2,3],3),mill:[[]],kiln:[[]],gate:permute([1,2,3,4,5,6],1),
  lake:permute(first,1),bamboo:permute([1,2,3],2),tower:first.flatMap(n=>permute(first,n)),peak:[[1],[2]],
};
const before=JSON.stringify(letters);
const sorted=a=>a.slice().sort().join(',');
assert.deepEqual(Object.keys(letters),route);
assert.deepEqual(Object.keys(hints),route);
assert.equal(readNumber('０．７５',true),.75);
assert.equal(readNumber('.5',true),.5);
assert.equal(readNumber('  ３　'),3);
assert.equal(readNumber('0.5'),null);
for(const raw of [' ',undefined,null,NaN,Infinity,3.5,-1,4,3,'1'])assert.equal(normalizeVariant(raw),0);
let checked=0;
for(const id of route){
  assert.equal(letters[id].length,3);
  for(let variant=0;variant<3;variant++){
    const [cards,n]=expected[id][variant];
    assert.equal(normalizeVariant(variant),variant);
    const input=cards.reduce((a,item)=>choose(id,a,item),[]);
    assert.deepEqual(input,cards);
    if(cards.length)assert.deepEqual(choose(id,input,cards.at(-1)),cards.slice(0,-1));
    assert(grade(id,variant,[],'').incomplete);
    assert(grade(id,variant,[1,1],n).incomplete);
    assert(grade(id,variant,[0],n).incomplete);
    assert(grade(id,variant,[16],n).incomplete);
    assert(grade(id,variant,input,n).ok,id+' expected result '+variant);
    if(n!=null)for(const value of [NaN,'4e2','-1','0/0','1,2',null,undefined,'']){
      assert(grade(id,variant,cards,value).incomplete);
    }
    const numbers=n==null?['']:Array.from({length:41},(_,i)=>id==='lake'?i/20:i);
    for(const picks of choices[id])for(const num of numbers){
      const {ok,message,incomplete}=grade(id,variant,picks,num);
      const correctCards=id==='tower'?sorted(cards)===sorted(picks):cards.join(',')===picks.join(',');
      const success=correctCards&&(n==null||num===n);
      assert(!incomplete);
      assert.equal(ok,success,JSON.stringify({id,picks,num,message}));
      assert(message.length>0&&message.length<=100,message);
      checked++;
    }
  }
}
for(const s of letters.gate)for(let i=1;i<=6;i++){
  assert.equal(versionsAt(s,i).every(v=>v===s.version),i>=Math.max(...s.ready));
}
for(const s of letters.bamboo){
  for(const [id,a,b] of s.calls)assert.deepEqual(s.returns.find(r=>r[0]===id),[id,a+b]);
}
for(const s of letters.mill.entries()){
  const [i,{start,arrive,serve,seconds}]=s;
  let q=start;
  for(let t=0;t<seconds;t++)q+=arrive-Math.min(q+arrive,serve);
  assert.equal(expected.mill[i][1],q);
}
assert.deepEqual(choose('bamboo',[1,2],3),[1,2]);
assert.equal(JSON.stringify(letters),before);
console.log('OK 师门回信 · 八境 24 组、'+checked+' 次交叉验算、乱序回信、提交印、零分和空白、输入校验');
