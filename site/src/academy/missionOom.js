import brand from '../../brand.cjs';
import {modelGB} from './budget.js';

// Decimal GB. All cards process distinct samples of the same length.
// These values are mirrored in the standalone Python lab and checked in CI.
export const tickets=[
  [7,8,24,2,3,32],
  [6,8,32,2,2,32],
  [4,4,32,2,3,32],
  [8,8,32,4,3,64],
  [3,4,32,2,2,32],
  [5,8,24,2,2,32],
].map(([billions,cards,capacity,reserve,perSample,target],id)=>
  ({id,billions,cards,capacity,reserve,perSample,target}));

export const stages=[0,1,2,3];
export const portions=[1,2,4,8];
export const stageNames=['各存全套','分优化器','再分梯度','再分权重'];

export function nextTicket(previous,random=Math.random){
  const pool=tickets.slice(1).filter(t=>t.id!==previous?.id);
  return pool[Math.floor(random()*pool.length)];
}

export function simulate(ticket,stage,micro,accumulation){
  if(!stages.includes(stage)||!portions.includes(micro)||!Number.isSafeInteger(accumulation)||accumulation<1)
    throw new RangeError('检查分片等级、每卡份数和轮数。');
  const states=modelGB(ticket.billions,ticket.cards,stage);
  const activation=ticket.perSample*micro;
  const total=states.total+activation+ticket.reserve;
  return {stage,micro,accumulation,states,activation,total,
    left:ticket.capacity-total,batch:ticket.cards*micro*accumulation};
}

// Prefer the least sharding, then the fewest rounds. This is a work order
// constraint, not a claim about real-world training speed.
export function bestPlan(ticket){
  for(const stage of stages){
    for(const micro of [...portions].reverse()){
      const rounds=ticket.target/(ticket.cards*micro);
      if(!Number.isInteger(rounds)||rounds<1)continue;
      const plan=simulate(ticket,stage,micro,rounds);
      if(plan.left>=0)return plan;
    }
  }
  return null;
}

export function problem(ticket,plan){
  const {stage,micro,total,states,batch}=plan;
  const {target,capacity,reserve,perSample}=ticket;
  if(total>capacity){
    if(states.total+reserve+perSample>capacity)return [0,'这一级即使每卡只做 1 份也装不下。试试让更多数据由几张卡分摊。'];
    return [1,'每张卡多了 '+(total-capacity)+' GB。每轮少做几份，就能少留一些中间结果。'];
  }
  if(target%(ticket.cards*micro))return [1,'按这个份数无法正好凑满目标。每轮所有卡的总份数必须能整除 '+target+'。'];
  const best=bestPlan(ticket);
  if(stage>best.stage)return [0,'装得下，但分得太多了。回到低一级，哪怕每轮先只试 1 份，够放吗？'];
  if(micro<best.micro)return [1,'这个等级选对了。还有空间让每张卡每轮多做几份，试试翻倍。'];
  if(batch!==target)return [2,'显存够了，但目前一次更新用掉 '+batch+' 份。用目标 '+target+' 除以每轮的 '+ticket.cards*micro+' 份，看看要攒几轮。'];
  return null;
}

export function checkAnswers(ticket,raw){
  const values=Array.from({length:4},(_,i)=>String(raw[i]??'').normalize('NFKC').trim());
  const [stage,micro,rounds,gb]=values.map(Number);
  if(!/^[0-3]$/.test(values[0]))return [0,'在 0、1、2、3 级里选一个，填数字。'];
  if(!/^[1248]$/.test(values[1]))return [1,'每卡每轮可做 1、2、4 或 8 份。'];
  if(!/^[1-9]\d{0,3}$/.test(values[2]))return [2,'请填至少 1 轮的整数。'];
  const plan=simulate(ticket,stage,micro,rounds);
  const fault=problem(ticket,plan);
  if(fault)return fault;
  if(!/^\d{1,4}(\.\d{1,4})?$/.test(values[3])||gb!==plan.total)
    return [3,'配置已合格。把表里该级的数、每卡一轮的中间结果和预留相加。保留小数，单位 GB 不用填。'];
  return null;
}

export function report(ticket,plan){
  const {id,cards,billions,reserve,capacity,perSample,target}=ticket;
  const {stage,micro,accumulation,states,total,left,activation,batch}=plan;
  return [
    '# '+brand.siteName+' · 训练显存排障报告 '+id,'',
    '教学模拟，容量按十进制 GB 计算。'+billions+'B 模型，'+cards+' 张卡，每张 '+capacity+' GB。目标是用 '+target+' 份样本更新一次模型。',
    '每个参数按权重 2 字节、梯度 2 字节、优化器与主权重 12 字节计算。每份中间结果 '+perSample+' GB。',
    '按工单优先选能满足要求的最低分片等级，再尽量增加每卡每轮份数。','',
    '## 逐卡核算','',
    '采用 '+stage+' 级分片。每卡的模型状态合计 '+states.total+' GB，其中权重 '+states.weights+' GB，梯度 '+states.gradients+' GB，优化器和主权重 '+states.optimizer+' GB。',
    '一轮的中间结果占 '+micro+' × '+perSample+' ＝ '+activation+' GB。算上预留，每卡共需 '+states.total+' ＋ '+activation+' ＋ '+reserve+' ＝ '+total+' GB，还剩 '+left+' GB。',
    '更新一次模型用 '+cards+' 张卡 × 每卡 '+micro+' 份 × '+accumulation+' 轮 ＝ '+batch+' 份。','',
    '## 复算','',
    '    python3 oom_mission.py --ticket '+id+' --stage '+stage+' --micro '+micro+' --accumulation '+accumulation,'',
    '假设等长样本、各轮复用中间结果的空间。真实峰值还受通信临时空间、分片聚合、序列长度等影响。请在目标设备实测。','',
  ].join('\n');
}
