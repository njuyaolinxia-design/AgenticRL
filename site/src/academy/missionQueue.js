import brand from '../../brand.cjs';
// One row per second. Limit the producer before it generates answers;
// no accepted answer can be dropped, even during a training outage.
export const workerLimit=5;
export const tickets=[
  // Waiting now, seconds left, generation ceiling, base training capacity,
  // capacity added per worker, generation floor, initial outage in seconds.
  [40,10,12,8,3,9,0],
  [15,6,10,6,3,6,1],
  [28,8,11,7,2,8,1],
  [24,10,13,9,3,8,1],
  [40,10,14,10,3,11,1],
  [32,8,12,8,3,9,1],
  [18,6,12,8,4,9,1],
  [24,8,13,8,3,8,1],
  [30,10,13,7,2,8,1],
].map(([start,seconds,ceiling,base,extra,floor,pause],id)=>
  ({id,start,seconds,ceiling,base,extra,floor,pause}));

export function nextTicket(previous,random=Math.random){
  const pool=tickets.slice(1).filter(t=>t.id!==previous?.id);
  return pool[Math.floor(random()*pool.length)];
}

const within=(value,limit)=>Number.isInteger(value)&&value>=0&&value<=limit;
export function replay(ticket,workers=0,rate=ticket.ceiling){
  const {start,seconds,ceiling,base,extra,pause}=ticket;
  if(!within(workers,workerLimit)||!within(rate,ceiling))throw new RangeError('工位或生成速度超出范围');
  let waiting=start,used=0;
  const capacity=base+extra*workers;
  const rows=[];
  for(let second=1;second<=seconds;second++){
    waiting+=rate;
    const trained=second<=pause?0:Math.min(waiting,capacity);
    waiting-=trained;
    used+=trained;
    rows.push({second,rate,trained,waiting});
  }
  return {workers,rate,capacity,rows,used,waiting};
}

// A clear queue alone is insufficient. First minimise hired workers,
// then maximise sustained generation without compromising the deadline.
export function bestPlan(ticket){
  for(let workers=0;workers<=workerLimit;workers++){
    for(let rate=ticket.ceiling;rate>=ticket.floor;rate--){
      const result=replay(ticket,workers,rate);
      if(result.waiting===0)return result;
    }
  }
  return null;
}

export function problem(ticket,plan){
  const {floor,seconds}=ticket;
  if(plan.rate<floor)return '新答案太少。每秒至少要生成 '+floor+' 份，不能靠停发或少发过关。';
  if(plan.waiting)return '到第 '+seconds+' 秒末还剩 '+plan.waiting+' 份。给旧答案多留一些训练位置，或增加工位。';
  const best=bestPlan(ticket);
  if(plan.workers>best.workers)return '能清空，但还可以少租工位。先按最低生成速度试算需要多少工位。';
  if(plan.rate<best.rate)return '工位数已经最少。在相同工位下，每秒还能多生成一些。';
  return '';
}

export function readNumber(raw){
  const value=String(raw??'').normalize('NFKC').trim();
  return /^\d{1,4}$/.test(value)?Number(value):null;
}

export function checkAnswers(ticket,values){
  const [workers,rate,used]=values.map(readNumber);
  if(!within(workers,workerLimit))return [0,'填 0 到 '+workerLimit+' 之间的整数。'];
  if(!within(rate,ticket.ceiling))return [1,'填 0 到 '+ticket.ceiling+' 之间的整数。'];
  if(!within(used,9999))return [2,'请填实际用掉的答案份数，写整数即可。'];
  const plan=replay(ticket,workers,rate);
  const reason=problem(ticket,plan);
  if(reason){
    const optimal=bestPlan(ticket);
    const index=rate<ticket.floor||workers===optimal.workers?1:0;
    return [index,reason];
  }
  if(used!==plan.used)return [2,'工位和速度都选对了。工位空着时也有处理能力，但不能算作训练用过的答案。把原有的和新来的加起来。'];
  return null;
}

export function report(ticket,plan){
  const before=replay(ticket);
  const {id,start,seconds,base,ceiling,floor,extra,pause}=ticket;
  return [
    '# '+brand.siteName+' · 训练队列排障报告 '+id,
    '',
    '这是教学模拟。每秒先生成，再从最早排队的答案开始训练。已生成的答案全部保留。',
    '原有 '+start+' 份。共观察 '+seconds+' 秒，开头 '+pause+' 秒暂停训练，生成继续。',
    '每秒至少生成 '+floor+' 份，原来每秒生成 '+ceiling+' 份、最多训练 '+base+' 份。',
    '每个新工位每秒多处理 '+extra+' 份。先满足清空期限，再尽量少租工位，同样的工位尽量多生成。',
    '',
    '## 修复结果',
    '',
    '新增 '+plan.workers+' 个工位，每秒生成 '+plan.rate+' 份，恢复后每秒最多训练 '+plan.capacity+' 份。',
    '期末等待量从 '+before.waiting+' 份降到 '+plan.waiting+' 份。实际用于训练 '+plan.used+' 份。',
    '核对总量　'+start+' ＋ '+plan.rate+' × '+seconds+' ＝ '+plan.used+' ＋ '+plan.waiting+'。',
    '',
    '| 秒末 | 原方案等候 | 新生成 | 实际训练 | 现方案等候 |',
    '| ---: | ---: | ---: | ---: | ---: |',
    ...plan.rows.map((row,i)=>'| '+[row.second,before.rows[i].waiting,row.rate,row.trained,row.waiting].join(' | ')+' |'),
    '',
    '## 复现',
    '',
    '在 queue_mission.py 所在目录运行以下命令。',
    '',
    '    python3 queue_mission.py --case '+id+' --workers '+plan.workers+' --rate '+plan.rate,
    '',
    '上线前还要检查真实机器提速是否符合假设、长回答造成的波动，以及旧答案是否仍适合训练。','',
  ].join('\n');
}
