import assert from 'node:assert/strict';
import {domains} from './src/academy/domains.js';
import {moduleQuiz} from './src/academy/moduleQuiz.js';

const modules=domains.flatMap(d=>d.modules);
const byId=(a,b)=>a-b;
assert.deepEqual(Object.keys(moduleQuiz).map(Number).sort(byId),
  modules.map(m=>m.id).sort(byId),'每个知识模块要对应一道自测');
const prompts=new Set();
const positions=[0,0,0];
for(const {id,title,practice,check} of modules){
  const {prompt,choices,correct,feedback}=moduleQuiz[id];
  const tag=id+' '+title;
  assert(!prompts.has(prompt),tag+' 题干重复');
  prompts.add(prompt);
  assert.notEqual(prompt,practice,tag+' 自测需要换个例子');
  assert.equal(choices.length,3,tag);
  assert.equal(feedback.length,choices.length,tag);
  assert.equal(new Set(choices).size,choices.length,tag+' 选项重复');
  assert.equal(new Set(feedback).size,feedback.length,tag+' 应按选择分别解释');
  assert(Number.isInteger(correct)&&correct>=0&&correct<choices.length,tag+' 答案编号越界');
  positions[correct]++;
  for(const part of [prompt,...choices,...feedback]){
    assert(typeof part==='string'&&part.trim().length>0&&part.trim()===part,tag+' 文本缺失或有多余空格');
    assert(!/https?:\/\//.test(part),tag+' 自测不应依赖外链');
    assert.notEqual(part,check,tag+' 自测反馈不能直接照搬例题答案');
  }
  assert(prompt.endsWith('？'),tag+' 需要明确的问题');
  // Avoid a visually conspicuous answer on narrow screens.
  const lengths=choices.map(c=>[...c].length);
  assert(Math.max(...lengths)-Math.min(...lengths)<=8,tag+' 选项长短相差过大');
}
assert(Math.max(...positions)-Math.min(...positions)<=2,'三个答案位置分布不均');

// Guard against accidentally moving a numerical choice without its key.
const answer=id=>moduleQuiz[id].choices[moduleQuiz[id].correct];
assert.equal(answer(1),'仍是 '+100*2/(2+6)+'%');
const updated=[5,3,3,1].map(n=>n+2);
const mean=updated.reduce((sum,n)=>sum+n,0)/updated.length;
assert.equal(answer(8),'仍是 '+(updated[0]-mean)+' 分');
assert.equal(answer(10),Math.max(11+4,11+3)+' GB');
assert.equal(answer(13),'分开用卡快 '+(4+4+5-12)+' 秒');
assert.equal(answer(18),'测 2 × 4，期望 '+2*4);
console.log('知识地图自测通过 '+modules.length+' 个模块、'+modules.length*3+' 条分项反馈与数值题核对。');
