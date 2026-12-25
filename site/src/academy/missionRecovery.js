import brand from '../../brand.cjs';
// Each row is [step, number of files that still pass verification, committed].
// Model, optimizer, data position and RNG are saved together at step boundaries.
export const shards=1024;
export const tickets=[
  // Packs per step, last completed step, last prefetched pack, snapshots.
  [4,13,56,[[8,1024,true],[10,1024,true],[11,1023,true],[12,1024,false]]],
  [3,20,66,[[14,1024,true],[16,1024,true],[18,1024,false],[20,1020,false]]],
  [5,12,65,[[8,1024,true],[10,1024,true],[12,1024,true]]],
  [2,31,68,[[30,1023,true],[27,1024,true],[24,1024,true]]],
  [8,15,128,[[9,1024,true],[11,1024,false],[13,1021,true]]],
  [4,18,80,[[14,1024,true],[12,1024,true],[16,1024,true],[18,1023,false]]],
  [6,11,78,[[10,1024,false],[8,1024,true],[6,1024,true]]],
  [5,24,130,[[18,1024,true],[20,1023,true],[22,1024,true],[24,1024,false]]],
  [3,16,54,[[10,1024,true],[14,1024,true],[12,1024,true],[16,1023,true]]],
].map(([size,done,fetched,rows],id)=>({id,size,done,fetched,
  saves:rows.map(([step,valid,committed])=>({step,valid,committed})),
}));

export function nextTicket(previous,random=Math.random){
  const available=tickets.slice(1).filter(t=>t.id!==previous?.id);
  return available[Math.floor(random()*available.length)];
}

export function blocker(save){
  if(!save)return '清单里找不到这一步。请填第一列里的步数。';
  if(save.valid!==shards)return '第 '+save.step+' 步有 '+(shards-save.valid)+' 份文件缺失或损坏。不能从别的步骤拼文件。';
  if(!save.committed)return '第 '+save.step+' 步还没有提交。即使文件都在，也得等保存程序确认整套存档可用。';
  return '';
}

export function bestPlan(ticket){
  const usable=ticket.saves.filter(save=>!blocker(save));
  if(!usable.length)return null;
  const step=Math.max(...usable.map(save=>save.step));
  return {step,first:step*ticket.size+1,redo:(ticket.done-step)*ticket.size};
}

// A pack can be repeated in the surviving model, skipped, or replayed after
// rollback. Only the first two are errors. Prefetched packs were never used.
export function simulate(ticket,step,first){
  const error=blocker(ticket.saves.find(save=>save.step===step));
  if(error)return {error};
  if(!Number.isInteger(first)||first<1||first>ticket.fetched+1)throw new RangeError('首包编号超出范围');
  const saved=step*ticket.size,used=ticket.done*ticket.size;
  const packs=Array.from({length:ticket.fetched},(_,i)=>{
    const id=i+1;
    if(id<=saved)return id<first?'已存':'重复';
    if(id<first)return '漏掉';
    return id<=used?'重算':'首次算';
  });
  return {saved,used,packs,offset:first-saved-1};
}

function number(raw){
  const value=String(raw??'').normalize('NFKC').trim();
  return /^\d{1,4}$/.test(value)?Number(value):null;
}

export function checkAnswers(ticket,values){
  const [step,first,redo]=values.map(number);
  const best=bestPlan(ticket);
  if(!best)return [0,'没有可靠存档，先暂停恢复。'];
  if(step==null)return [0,'请填清单里的步数，只写数字。'];
  const reason=blocker(ticket.saves.find(save=>save.step===step));
  if(reason)return [0,reason];
  if(step!==best.step)return [0,'这份存档可以用。还有更晚的可靠存档，选它可以少重算一些。'];
  if(!first)return [1,'从编号 1 开始，请填首包编号。'];
  if(first!==best.first)return [1,first===ticket.fetched+1?
    '预读的包还没参与训练。先算存档里已经用到几号包。':
    first>best.first?'跳得太远，会漏包。从存档最后用过的下一包开始。':'会重复使用存档里已有的包。上一步用完的最后一包也要跳过。'];
  if(redo==null)return [2,'填要重算的包数。如果完全没丢进度，就填 0。'];
  if(redo!==best.redo)return [2,redo===ticket.fetched-best.first+1?
    '只预读的包还没算过。用停机时算完的包数减去存档里已有的包数。':
    '先算丢了几步，再乘每步用掉的包数。最新一步也可能保存成功。'];
  return null;
}

export function report(ticket){
  const {id,size,done,fetched,saves}=ticket;
  const {step,first,redo}=bestPlan(ticket);
  return [
    '# '+brand.siteName+' · 训练恢复报告 '+id,'',
    '教学模拟。1,024 张卡各存一份文件。同一步的全部文件通过检查且有提交标记，才能恢复。编号从 1 开始。',
    '每步用 '+size+' 包，停机前算完 '+done+' 步，用到第 '+done*size+' 包。只预读到第 '+fetched+' 包。','',
    '| 步 | 完好文件 | 已提交 | 检查结果 |','| ---: | ---: | --- | --- |',
    ...saves.map(s=>'| '+[s.step,s.valid,s.committed?'是':'否',blocker(s)||(step===s.step?'采用':'可用，较早')].join(' | ')+' |'),
    '','## 续跑方案','',
    '恢复第 '+step+' 步的整套训练状态。已用 '+step+' × '+size+' ＝ '+(first-1)+' 包，从第 '+first+' 包继续。',
    '重算（'+done+' − '+step+'）× '+size+' ＝ '+redo+' 包。预读的 '+(fetched-done*size)+' 包首次参加训练，不计入重算。',
    '重算后从第 '+(done*size+1)+' 包接上新数据。对外已经生效的写入另查回执。','',
    '## 复现','',
    '    python3 recovery_mission.py --case '+id+' --step '+step+' --first '+first,'',
    '这里只核对存档与输入编号。实际恢复还要核对模型、优化器和随机状态，必要时比较不中断运行的结果。','',
  ].join('\n');
}
