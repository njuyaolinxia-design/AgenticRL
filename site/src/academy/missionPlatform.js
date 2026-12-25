import brand from '../../brand.cjs';
// Each round has ordered phases: issue, generate, check, then train. Dispatch
// never exceeds the first two capacities. Only scored, whole groups can wait.
export const tickets=[
  // cards, per writer, scoring pool, per trainer, rounds, outage round, queue limit
  [7,4,11,3,4,3,2],
  [8,4,9,3,5,3,2],
  [6,4,10,4,4,2,1],
  [6,5,11,3,6,4,2],
  [8,3,16,3,4,2,2],
  [7,2,10,5,6,5,1],
  [5,6,10,4,5,4,3],
  [8,4,15,4,6,3,2],
  [7,3,15,5,5,3,1],
].map(([cards,write,judge,train,rounds,outage,limit],id)=>
  ({id,cards,write,judge,train,rounds,outage,limit}));

export function nextTicket(previous,random=Math.random){
  const pool=tickets.slice(1).filter(t=>t.id!==previous?.id);
  return pool[Math.floor(random()*pool.length)];
}

const within=(n,low,high)=>Number.isInteger(n)&&n>=low&&n<=high;
export function capacity(t,writers){
  if(!within(writers,1,t.cards-1))throw new RangeError('生成和训练各至少要一张卡。');
  const trainers=t.cards-writers;
  const generate=writers*t.write, start=Math.min(generate,t.judge);
  const train=trainers*t.train, reduced=train-t.train;
  return {writers,trainers,generate,start,train,reduced,rate:Math.min(start,train)};
}

export function simulate(t,writers,rate,emergency,fault=true){
  const cap=capacity(t,writers);
  if(!within(rate,1,cap.start)||!within(emergency,0,rate))
    throw new RangeError('超出发题范围。');
  const rows=[];
  let issued=0,used=0,waiting=0,peak=0;
  for(let round=1;round<=t.rounds;round++){
    const down=fault&&round===t.outage;
    const sent=down?emergency:rate;
    const slots=down?cap.reduced:cap.train;
    const trained=Math.min(waiting+sent,slots);
    waiting+=sent-trained;
    peak=Math.max(peak,waiting);
    issued+=sent;
    used+=trained;
    rows.push({round,down,sent,slots,trained,waiting});
  }
  return {cap,writers,rate,emergency,rows,issued,used,waiting,peak,
    safe:rate<=cap.rate&&peak<=t.limit&&waiting===0};
}

// The tie breaker is fewer writer cards to leave more room for training.
// A trainer outage may borrow only queue space that can be repaid by the end.
export function bestPlan(t){
  let best=capacity(t,1);
  for(let n=2;n<t.cards;n++){
    const cap=capacity(t,n);
    if(cap.rate>best.rate)best=cap;
  }
  const catchUp=(t.rounds-t.outage)*(best.train-best.rate);
  const emergency=Math.min(best.rate,best.reduced+Math.min(t.limit,catchUp));
  return simulate(t,best.writers,best.rate,emergency);
}

function integer(raw){
  const text=String(raw??'').normalize('NFKC').trim();
  return /^\d{1,4}$/.test(text)?Number(text):null;
}

export function checkAnswers(t,answers){
  const [writers,rate,emergency,used]=answers.map(integer);
  if(!within(writers,1,t.cards-1))return [0,'两边都要有卡。生成端可以分 1 到 '+(t.cards-1)+' 张。'];
  const cap=capacity(t,writers),best=bestPlan(t);
  if(writers!==best.writers){
    if(cap.rate===best.rate)return [0,'平时已经能达到最高速度。试着少给生成端一张卡，把余力留在训练端。'];
    return [0,'这样平时最多跑 '+cap.rate+' 组。'+(writers>best.writers?
      '训练端来不及。匀一张卡给训练端，再比较三处上限。':'生成端写得慢。多给它一张卡，再比较三处上限。')];
  }
  if(rate!==best.rate)return [1,'分卡正确。平时生成、判分、训练的上限依次是 '+[cap.generate,t.judge,cap.train].join('、')+' 组。三个环节都能做到的最大数是多少？'];
  if(!within(emergency,0,rate))return [2,'这一轮只能少发或照常发，请填 0 到 '+rate+' 的整数。'];
  const plan=simulate(t,writers,rate,emergency);
  if(plan.peak>t.limit)return [2,'故障轮会剩下 '+plan.peak+' 组，上限是 '+t.limit+' 组。少发几组，已经发出的不能扔。'];
  if(plan.waiting)return [2,'最后还有 '+plan.waiting+' 组没用上。恢复后每轮只能多用 '+(cap.train-rate)+' 组，故障那轮需要再少发。'];
  if(emergency<best.emergency)return [2,'能按时做完。故障轮再多发一组试试，既要看排队上限，也要看后面能补多少。'];
  if(used!==best.used)return [3,'前三项正确。平时发了 '+(t.rounds-1)+' 轮，加上故障轮。期末没有积压，每组只算一次，单位是组。'];
  return null;
}

export function report(t){
  const {writers,rate,emergency,cap,rows,peak,used}=bestPlan(t);
  return [
    '# '+brand.siteName+' · 问道峰训练平台设计 '+t.id,'',
    '## 容量假设','',
    '教学模拟。每组是同一道题的四份答案。每轮先发题，再生成、判分、训练。题源充足，起初没有积压。假设各卡独立，服务能力可以相加。',
    '显卡共 '+t.cards+' 张，每张生成卡每轮写 '+t.write+' 组，每张训练卡每轮学 '+t.train+' 组。判分池独立部署，每轮最多判 '+t.judge+' 组。',
    '连续 '+t.rounds+' 轮，第 '+t.outage+' 轮少一张训练卡。每轮结束最多积压 '+t.limit+' 组，最后清空。','',
    '## 分配与数据流','',
    '    发题 → 生成（'+writers+' 卡）→ 判分池 → 已判分队列 → 训练（'+cap.trainers+' 卡）',
    '      ↑                                ↓',
    '      └──────── 按可用训练卡数调整发题量 ──────┘','',
    '三处上限依次为 '+cap.generate+'、'+t.judge+'、'+cap.train+' 组。选能持续达到每轮 '+rate+' 组的最少生成卡数，余下用于训练。','',
    '## 故障演练','',
    '第 '+t.outage+' 轮开始前发现一张训练卡掉线。剩余训练端可用 '+cap.reduced+' 组，本轮发 '+emergency+' 组。已生成的整组保留，先到先用。下一轮起恢复，每轮最多补 '+(cap.train-rate)+' 组。',
    '如果没按时恢复，暂停发新题并重新估算容量。若训练整体中断，核对最近一次完整且已提交的存档、已处理组号和数据位置，检查版本后再接单。','',
    '| 轮 | 发题 | 训练上限 | 实际训练 | 轮末等待 |',
    '| ---: | ---: | ---: | ---: | ---: |',
    ...rows.map(r=>'| '+[r.round,r.sent,r.slots,r.trained,r.waiting].join(' | ')+' |'),'',
    '## 量化验收','',
    '共发 '+used+' 组，完成 '+used+' 组（'+(used*4)+' 份答案），轮末最多等待 '+peak+' 组，最后等待 0 组。','',
    '    python3 platform_mission.py --case '+t.id+' --writers '+writers+' --rate '+rate+' --emergency '+emergency,'',
    '真实系统还需实测各阶段速度、单卡显存、权重同步和故障恢复时间。同步训练组内如果某张卡掉线，可能整组停工。','',
  ].join('\n');
}
