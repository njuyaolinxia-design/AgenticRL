import assert from 'node:assert/strict';
import {glossary} from './src/academy/glossary.js';
import {projects} from './src/academy/projects.js';
import {regions} from './src/academy/world/regions.js';
import {answer} from './src/academy/tutor/answers.js';

function check(text,context={}){
  const result=answer(text,context);
  assert(!result.unknown,text);
  assert(regions.some(r=>r.id===result.realm));
  assert(result.topic&&result.title&&result.text.includes('\n')&&!result.text.includes('undefined'));
  assert(/^\/(?!\/)/.test(result.path));
  assert.equal(new Set(result.follow).size,2);
  for(const q of result.follow)assert(!answer(q,{...result,turn:2}).unknown,text+' → '+q);
  return result;
}
for(const entry of Object.values(glossary)){
  assert.equal(check(entry.label).topic,entry.id);
  assert.equal(check(entry.english).topic,entry.id);
}
for(const [name,,,path] of projects)assert.equal(check(name+' 怎么入门？').path,path);
for(const r of regions){
  const opts={realm:r.id};
  assert.equal(check(r.place,opts).realm,r.id);
  assert.equal(check('还是没懂',opts).realm,r.id);
}
for(const [q,id] of [
  ['奖励是 0，代表做错了吗？','reward'],['为什么队列越来越长？','queue'],['显存不够怎么办？','oom'],
  ['版本差怎么算？','staleness'],['GRPO 里缺分能填零吗？','timeout'],['工具回信乱序怎么办？','calls'],
  ['存下来的轨迹为什么还得重跑？','replay'],['怎么比较有效吞吐？','throughput'],
  ['青舟和朱舟有啥区别？','trajectory'],['1 号船的第 2 趟要怎么找','trajectory'],
  ['显存爆了','oom'],['ＫＶ　Ｃａｃｈｅ怎么算','kv'],['策略滞后','staleness'],
  ['verl 故障怎么定位','incident'],['verl 权重同步卡住了','syncstall'],['verl 训练爆显存','oom'],
  ['学习率','rate'],['策略梯度','pg'],['FSDP 和 DP 有什么区别','fsdp+dp'],
  ['vLLM 和 SGLang 有什么区别','vllm+sglang'],['读 verl 源码','source'],['训练为什么这么慢','profile'],['PPO vs GRPO','ppo+grpo'],
])assert.equal(check(q).topic,id,q);
const intro=check('GRPO 是什么');
for(const [i,q] of ['还是没懂','为什么','换个例子','再深入点','怎么计算'].entries()){
  const n=check(q,{topic:intro.topic,turn:i+1});
  assert.equal(n.topic,intro.topic);
  assert.notEqual(n.text,intro.text);
}
for(const question of ['讲个例子','能给我讲讲吗','我说的那个呢','那如果…','能再说一遍吗','换种说法','我不懂']){
  assert.equal(check(question,intro).topic,intro.topic,question);
}
assert.match(check('那如果都对了呢',intro).text,/同.*0/);
assert.equal(check('和 PPO 有什么区别？',intro).topic,'grpo+ppo');
assert.equal(check('显存爆了',intro).realm,'kiln');
assert.equal(new Set([1,2,3].map(level=>check('KV Cache',{level}).text)).size,3);
for(const q of ['今天天气怎样','为什么太阳从东边升起','',null,'constructor','__proto__']){
  const unknown=answer(q,{topic:'reward'});
  assert(unknown.unknown&&unknown.follow.length===2);
}
console.log('OK 师父答疑 · 八境、词典、框架、口语提问、跨境、难度、追问与未知问题');
