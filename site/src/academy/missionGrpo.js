import brand from '../../brand.cjs';
// One logit, one action per answer, no reference-policy penalty.
// One group uses the same old policy for every optimization step.
export const rules={honest:'答对得分',flat:'全给满分',reverse:'答错得分'};
export const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
export const sigmoid=z=>1/(1+Math.exp(-z));
export const round=n=>Number(n.toFixed(6));

export function normalize(scores){
  if(scores.length!==4||Array.from(scores).some(v=>!Number.isFinite(v)))
    throw new RangeError('先收齐四份分数。');
  const avg=mean(scores);
  const std=Math.sqrt(mean(scores.map(s=>(s-avg)**2)));
  return {avg,std,advantages:scores.map(s=>std===0?0:(s-avg)/std)};
}

export function contribution(ratio,advantage){
  const bounded=Math.min(1.2,Math.max(0.8,ratio));
  const raw=ratio*advantage;
  const clipped=bounded*advantage;
  return {raw,clipped,term:Math.min(raw,clipped),stopped:raw>clipped};
}

// Deterministic teaching draw shared with the downloadable Python exercise.
export function sample(z=0,seed=1,rule='honest'){
  if(!Object.hasOwn(rules,rule))throw new RangeError('检查打分规则。');
  const old=sigmoid(z);
  const answers=Array.from({length:4},()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/2**32<old?7:9;
  });
  const scores=answers.map(answer=>Number(rule==='flat'||answer===(rule==='honest'?7:9)));
  return {seed,answers,scores,before:old,...normalize(scores)};
}

export function at(group,z){
  const p=sigmoid(z);
  const terms=group.answers.map((answer,i)=>{
    const is7=answer===7;
    const ratio=is7?p/group.before:(1-p)/(1-group.before);
    const advantage=group.advantages[i];
    const item=contribution(ratio,advantage);
    const gradient=item.stopped?0:ratio*advantage*(Number(is7)-p);
    return {...item,ratio,gradient};
  });
  const gradient=mean(terms.map(t=>t.gradient));
  const objective=mean(terms.map(t=>t.term));
  const next=z+0.8*gradient;
  return {p,terms,objective,gradient,next,after:sigmoid(next)};
}

export function train(rounds=6,steps=3,rule='honest'){
  if(!Number.isInteger(rounds)||rounds<1||rounds>20||!Number.isInteger(steps)||steps<1||steps>5)
    throw new RangeError('练习限 1～20 组，每组 1～5 步。');
  let z=0,seed=1;
  return Array.from({length:rounds},()=>{
    const group=sample(z,seed,rule);
    seed=group.seed;
    const updates=Array.from({length:steps},()=>{
      const row=at(group,z);
      z=row.next;
      return row;
    });
    return {...group,updates,after:sigmoid(z)};
  });
}

// Each group has two high and two low scores. Alternate positive/negative
// examples and include both sides of the clip interval.
export const tickets=[
  [[2,0,2,0],50,70],[[0,2,2,0],50,30],
  [[4,0,0,4],40,32],[[1,3,3,1],40,60],
  [[5,1,5,1],50,55],[[2,6,2,6],50,45],
  [[6,2,2,6],40,20],[[1,5,1,5],40,48],
].map(([scores,old,now],i)=>({id:i+1,scores,old,now}));

export function nextTicket(previous,random=Math.random){
  const available=tickets.filter(t=>t.id!==previous?.id);
  return available[Math.floor(random()*available.length)];
}

export function solution(ticket){
  const {scores,old,now}=ticket;
  const {avg,std,advantages:[advantage]}=normalize(scores);
  const ratio=now/old;
  const result=contribution(ratio,advantage);
  return {avg,std,advantage,ratio,...result,values:[avg,advantage,ratio,result.term]};
}

export function readValue(raw){
  const value=String(raw??'').normalize('NFKC').trim().replace('−','-').replace(',','.');
  return /^[+-]?(?:\d{1,3}(?:\.\d{1,4})?|\.\d{1,4})$/.test(value)?Number(value):null;
}

export function checkAnswers(ticket,raw){
  const {scores,old,now}=ticket;
  const {values,avg,std,advantage}=solution(ticket);
  const hints=[
    '把 '+scores.join('、')+' 加起来，再除以 4。四份都算进去。',
    '第一份得 '+scores[0]+' 分。先减去均分 '+avg+'，再除以标准差 '+std+'。比均分低时记得带负号。',
    '用现在的 '+now+' 除以原来的 '+old+'。先算原始倍数，暂时别把它限制在 0.8～1.2。',
    '将原始倍数和限制后的倍数分别乘以 '+advantage+'，再取较小的数。'+
      (advantage<0?'两个负数里，离 0 更远的数更小。':'如果倍数低于 0.8，正优势下仍要选较小的原始项。'),
  ];
  for(let i=0;i<values.length;i++){
    const v=readValue(raw[i]);
    if(v===null)return [i,'请填一个数，可以带负号或小数点。不需要写单位。'];
    if(v!==values[i])return [i,hints[i]];
  }
  return null;
}

export function report(ticket){
  const {scores,old,now,id}=ticket;
  const {avg,std,advantage,ratio,raw,clipped,term}=solution(ticket);
  return [
    '# '+brand.siteName+' · 简化 GRPO 计算报告 '+id,'',
    '四份分数为 '+scores.join('、')+'。以下只核对第一份回答，它在本题只选一次。','',
    '1. 组内均分为 '+avg+'，按 4 作分母得到总体标准差 '+std+'。',
    '2. 第一份优势为（'+scores[0]+' − '+avg+'）÷ '+std+' ＝ '+advantage+'。',
    '3. 这份回答的概率从 '+old+'% 变为 '+now+'%，当前概率除以旧概率得 '+ratio+'。',
    '4. 原始项为 '+raw+'，把概率比限制到 0.8～1.2 再乘优势得 '+clipped+'。取较小值得 '+term+'。','',
    '这里算的是单份答案对目标的贡献。整组还要取平均，模型沿目标增加的方向调整参数。','',
    '## 复算','',
    '    python3 grpo_mission.py --ticket '+id,'',
    '教学模型只有两个可能答案，省略参考模型惩罚。训练演示可另运行 python3 grpo_mission.py。','',
  ].join('\n');
}
