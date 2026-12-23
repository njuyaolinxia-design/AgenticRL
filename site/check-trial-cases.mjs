import assert from 'node:assert/strict';
import {trialQuestions} from './src/academy/trialQuestions.js';
import {calculationIndex as calc,drawTrial,readTrialValue,trialBank} from './src/academy/trialCases.js';

// Solve each exercise from what a learner sees, independently of its answer key.
const solve={
  ferry:([old,goal])=>old+(goal-old)*.5,
  mill:([initial,duration,rate,pause,used])=>initial+rate*duration-used*(duration+pause),
  kiln:([page,a,b])=>[a,b].reduce((sum,length)=>sum+(page-length%page)%page,0),
  gate:([latest,limit,a,n,b,m,c,k])=>[[a,n],[b,m],[c,k]]
    .reduce((sum,[version,count])=>latest-version<=limit?sum+count:sum,0),
  lake:([a,b,c])=>a-(a+b+c)/3,
  bamboo:([total,request,tool])=>request+(total-request-tool),
  tower:([count,...receipts])=>count-new Set(receipts).size,
  peak:([seconds,total,expired,timeout])=>(total-expired-timeout)/seconds,
};

assert.deepEqual([' 03','０','１２','０9'].map(readTrialValue),[3,0,12,9]);
for(const invalid of ['',' ','-1','+1','1.2','1,2','1e1','2份','10000','00 1','0x2','²',3,null]){
  assert.equal(readTrialValue(invalid),null);
}
let seed=83;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
const original=JSON.stringify(trialQuestions);
for(const id of Object.keys(trialQuestions)){
  const outputs=new Set(),prompts=new Set(),positions=new Set();
  for(let i=0;i<1000;i++){
    const previous=i===999?999999:Math.floor(random()*1e6);
    const q=trialBank(id,previous)[calc];
    assert.ok(q.unit&&q.reason&&q.guide.startsWith('/')&&!q.choices);
    assert.equal(solve[id](q.prompt.match(/[0-9]+/g).map(Number)),q.correct,q.prompt);
    assert.equal(readTrialValue(String(q.correct)),q.correct);
    outputs.add(q.correct);
    prompts.add(q.prompt);
    const focus=i%5;
    const round=drawTrial(id,{focus,previous,random});
    assert.equal(round.deck[0],focus);
    assert.equal(round.deck.length,3);
    assert.equal(new Set(round.deck).size,3);
    assert.ok(round.deck.includes(calc));
    assert.notEqual(round.bank[calc].correct,q.correct);
    assert.deepEqual(round.bank[calc],trialBank(id,round.variant)[calc]);
    for(const j of round.deck.filter(x=>x!==calc)){
      const base=trialQuestions[id][j],now=round.bank[j];
      assert.equal(now.choices[now.correct],base.choices[base.correct]);
      positions.add(now.correct);
    }
    const retry=drawTrial(id,{missed:round.deck,previous:round.variant,random});
    assert.deepEqual(new Set(retry.deck),new Set(round.deck));
    assert.notEqual(retry.bank[calc].correct,round.bank[calc].correct);
    // Repeating exactly the same random seed must also change the answer.
    const repeat=drawTrial(id,{previous,random:()=>(previous+.5)/1e6});
    assert.notEqual(repeat.bank[calc].correct,q.correct);
  }
  assert.equal(positions.size,3);
  assert.ok(outputs.size>=10&&prompts.size>=40,id+' needs more variation');
}
assert.equal(JSON.stringify(trialQuestions),original);
console.log('OK 八境考核 · 8000 组手算交叉复算、换数重练、选项洗牌、聚焦错题与输入校验');
