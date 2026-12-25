import brand from '../../brand.cjs';
// One answer = one valid action. Pinned verl uses a separate path for singletons.
export const sourceUrl='https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/core_algos.py';
export const rawUrl='https://raw.githubusercontent.com/verl-project/verl/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/core_algos.py';
export const options=[
  {label:'两边都沿用旧算法',off:1,on:1},
  {label:'两边都按总份数算',off:0,on:0},
  {label:'默认沿用，打开才换',off:1,on:0},
];

// The three candidate logs move around on each independent ticket.
export const tickets=[
  // Group scores, enable the new option for the requested call, patch order.
  [[1,1,0,0],true, [0,1,2]],
  [[1,0,0],false, [2,0,1]],
  [[2,2,0,0,0],true, [1,2,0]],
  [[3,1,1,1],true, [0,1,2]],
  [[2,0,2,0,2,0],false, [1,2,0]],
  [[1,0],true, [2,1,0]],
  [[5,2,1,0,0],false, [0,1,2]],
  [[2,1,0,1,2,0],true, [0,2,1]],
  [[4,0,2,0],false, [2,1,0]],
].map(([scores,on,order],id)=>({id,scores,on,order}));

export function nextTicket(previous,random=Math.random){
  const choices=tickets.slice(1).filter(t=>t.id!==previous?.id);
  return choices[Math.floor(random()*choices.length)];
}

export function scale(scores,correction){
  if(![0,1].includes(correction)||scores.length<2||!scores.every(Number.isFinite))
    throw new RangeError('需要至少两份完整的分数，校正量填 0 或 1。');
  const mean=scores.reduce((a,b)=>a+b,0)/scores.length;
  const squares=scores.reduce((sum,r)=>sum+(r-mean)**2,0);
  const divisor=scores.length-correction;
  const std=Math.sqrt(squares/divisor);
  const advantages=scores.map(r=>(r-mean)/(std+1e-6));
  return {mean,squares,divisor,std,advantages};
}

export function audit(ticket){
  const value=c=>scale(ticket.scores,c).advantages[0].toFixed(3);
  return ticket.order.map((index,i)=>{
    const {off,on}=options[index];
    return {id:i+1,off:value(off),on:value(on),ok:off===1&&on===0};
  });
}

export function solution(ticket){
  const correction=ticket.on?0:1;
  return [correction,ticket.scores.length-correction,audit(ticket).find(row=>row.ok).id];
}

export function checkAnswers(ticket,entries){
  const numbers=[0,1,2].map(i=>{
    const s=String(entries[i]??'').normalize('NFKC').trim();
    return /^[0-9]{1,2}$/.test(s)?Number(s):null;
  });
  const [correction,divisor,patch]=solution(ticket);
  if(![0,1].includes(numbers[0]))return [0,'校正量填 0 或 1。'];
  if(numbers[0]!==correction)return [0,ticket.on?'这次打开了开关，要除以全部份数。总份数要减掉几？':'旧调用没有打开开关，仍按少一份算。要从总份数减掉几？'];
  if(numbers[1]!==divisor)return [1,'用全组的 '+ticket.scores.length+' 份减去刚才填的校正量。'];
  const log=audit(ticket).find(row=>row.id===numbers[2]);
  if(!log)return [2,'从表里选一个补丁，填 1、2 或 3。'];
  if(log.id!==patch)return [2,log.off!==scale(ticket.scores,1).advantages[0].toFixed(3)?
    '它改变了默认结果。没有打开开关时，原来的实验也要能复现。':
    '旧实验保住了，但打开开关后结果没有变。要让两列都符合要求。'];
  return null;
}

export function report(ticket){
  const [correction,divisor,patch]=solution(ticket);
  const {mean,std,advantages}=scale(ticket.scores,correction);
  return [
    '# '+brand.siteName+' · verl 源码对照报告 '+ticket.id,'',
    '这是固定版的公式复算，未运行框架。一次只比较同一道题的完整答卷，每份只有一个有效动作。',
    '分数为 '+ticket.scores.join('、')+'。本次'+(ticket.on?'打开新开关':'沿用默认设置')+'。',
    '校正量 '+correction+'，分母 '+ticket.scores.length+' − '+correction+' ＝ '+divisor+'。',
    '均分约 '+mean.toFixed(3)+'，标准差约 '+std.toFixed(3)+'。优势分母还加了 0.000001。',
    '各份优势约为 '+advantages.map(n=>n.toFixed(3)).join('、')+'。','',
    '## 两次调用都要核对','',
    '| 补丁 | 默认 | 打开开关 |','| --- | --- | --- |',
    ...audit(ticket).map(row=>'| '+row.id+' | '+row.off+' | '+row.on+' |'),
    '','补丁 '+patch+' 同时通过两项检查。默认校正量为 1，显式打开 population_std 才改用 0。',
    '','    python3 verl_mission.py --case '+ticket.id+' --answers '+solution(ticket).join(' '),'',
    '[固定版源码]('+sourceUrl+'#L300-L363)　·　[torch.std 说明](https://docs.pytorch.org/docs/stable/generated/torch.std.html)','',
    '只修改普通 GRPO 函数。未修改向量化版本和训练入口，脚本生成独立副本。','',
  ].join('\n');
}
