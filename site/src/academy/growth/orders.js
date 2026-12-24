// Three rotating practice sets per order. All numbers belong to the exercise.
const receipts=[
  {first:21,scores:[1,1,0,1],arrivals:[2,0,2,3]},
  {first:31,scores:[0,0,1,0],arrivals:[3,1,0,1]},
  {first:41,scores:[0,1,1,0],arrivals:[1,1,3,2]},
];
const limits=[
  {backlog:12,seconds:4,minimum:8,card:15,base:4,per:2},
  {backlog:8,seconds:4,minimum:16,card:24,base:5,per:3},
  {backlog:9,seconds:3,minimum:3,card:18,base:5,per:3},
];
const releases=[
  {version:8,ready:[2,4],first:21,size:4,files:[2,2,2],commits:[1,2]},
  {version:9,ready:[5,3],first:41,size:6,files:[2,2,1],commits:[1]},
  {version:10,ready:[2,3],first:101,size:8,files:[2,2,2],commits:[1,2,3]},
];
export const sets={receipt:receipts,capacity:limits,release:releases};
const count=n=>Number.isInteger(n)&&n>=1&&n<=8;
const integer=text=>{
  const str=String(text).trim().normalize('NFKC');
  return /^\d{1,3}$/.test(str)?Number(str):null;
};
const incomplete=message=>({ok:false,incomplete:true,message});
const retry=message=>({ok:false,message});
const pass=message=>({ok:true,message});

// Keep the original log intact. Reconstruct the proposed ledger each time.
export function ledger(scene,{row,fetch}){
  const {scores,first,arrivals}=scene;
  const originals=scores.map((score,i)=>({id:first+i,score}));
  const log=arrivals.map((n,i)=>({...originals[n],row:i+1}));
  const pulled=originals.find(r=>r.id===fetch);
  const entries=log.filter(r=>r.row!==row);
  if(pulled)entries.push(pulled);
  const copies=id=>entries.filter(x=>x.id===id).length;
  return {log,pulled,orders:originals.map(({id})=>({id,count:copies(id)})),entries};
}
export function judgeReceipt(scene,d){
  const {log,pulled,entries,orders}=ledger(scene,d);
  const removed=log.find(r=>r.row===d.row);
  if(!removed)return incomplete('先点一条要移走的重送回信。');
  if(!pulled)return incomplete('选一个单号，从原账取回它的评分。');
  const sum=integer(d.sum);
  if(sum===null||sum>4)return incomplete('四份各得 0 或 1 分，合计请填 0 到 4 的整数。');
  if(!log.some(r=>r.id===removed.id&&r.row<d.row)){
    return retry('这条回信第一次出现，应当保留。按单号核对，只移走同一单后来重送的那一条。');
  }
  if(orders.some(r=>r.count!==1))return retry('有单号出现两次，有单号还空着。请从原账取回缺失的那一份。');
  const total=entries.reduce((n,r)=>n+r.score,0);
  if(sum!==total)return retry('四个单号已经配齐。把保留的三条和取回的一条相加，移走的重送不算分。');
  return pass('移走第 '+d.row+' 条重送，从原账取回 '+pulled.id+' 号的 '+pulled.score+' 分。四个单号各入账一次，共 '+total+' 分。');
}

// One active slot processes one answer per tick. New work arrives first.
// Save 1 GiB for transient use. The teaching model refuses an unsafe start.
export function dispatch(scene,{workers,input}){
  if(!count(workers)||!count(input))return null;
  const {backlog,seconds,base,per,card}=scene;
  const used=base+workers*per;
  const safe=used+1<=card;
  const rows=[];
  let waiting=backlog;
  if(safe)for(let sec=1;sec<=seconds;sec++){
    const before=waiting;
    const processed=Math.min(waiting+input,workers);
    waiting+=input-processed;
    rows.push({sec,before,processed,after:waiting});
  }
  return {used,safe,waiting,rows,received:safe?input*seconds:0};
}
export function judgeCapacity(scene,d){
  const result=dispatch(scene,d);
  if(!result)return incomplete('并行数和每秒接单数都要在 1 到 8 之间。');
  const {used,safe,waiting,received}=result;
  if(!safe)return retry('启动被拦下了。显存要能放下固定占用和所有并行任务，还要留 1 GiB。先调低并行数。');
  if(received<scene.minimum)return retry('只接了 '+received+' 份新单。每秒接单数乘以 '+scene.seconds+'，至少要达到 '+scene.minimum+' 份。');
  if(waiting)return retry('还有 '+waiting+' 份排队。每秒处理量减去每秒新单量，才是能消掉的积压。留意最低接单量。');
  return pass('并行 '+d.workers+' 份，显存占用 '+used+' / '+scene.card+' GiB。'+scene.seconds+' 秒接入 '+received+' 份新单，并清空 '+scene.backlog+' 份积压。');
}

// A frozen model serves both replicas for this run. A commit certifies
// a contiguous prefix of whole batches, including all earlier batches.
export function outage(scene,second){
  if(!Number.isInteger(second)||second<1||second>6)return null;
  const {ready,version,first,size,files,commits}=scene;
  const versions=ready.map(sec=>sec<=second?version:version-1);
  const compatible=versions.every(v=>v===version);
  const batches=files.map((n,i)=>({
    number:i+1,files:n,marked:commits.includes(i+1),
    start:first+i*size,end:first+(i+1)*size-1,
  }));
  return {versions,compatible,batches};
}
export function judgeRelease(scene,d){
  const run=outage(scene,d.second);
  if(!run)return incomplete('先选择放行时刻。');
  if(!d.cut)return incomplete('先模拟一次切换与断电。');
  if(!run.compatible)return retry('切换得太早，两台还没有全部就绪。这批可能混入旧模型的答案。请调整放行时间，再演练一次。');
  const chosen=run.batches.find(r=>r.number===d.batch);
  if(!chosen)return incomplete('请选一批作为恢复依据。');
  const first=integer(d.first);
  if(first===null||!first)return incomplete('续跑题号请填 1 到 999 的整数。');
  if(d.second>Math.max(...scene.ready))return retry('版本一致，但多等了一会儿。本轮要在两台都就绪的第一秒立即放行。');
  if(chosen.files!==2||!chosen.marked)return retry('这批没有完整提交。两份文件齐全且有提交记录，才可以从这一批恢复。');
  const latest=run.batches.filter(r=>r.files===2&&r.marked).at(-1);
  if(chosen!==latest)return retry('后面还有一批也完成了提交。恢复到更早的位置会多做一批，请选最后一次完整提交。');
  if(first!==chosen.end+1)return retry('已提交的题不用重做，没提交的题不能跳过。起始题号加上已提交批数乘每批题数，就是续跑题号。');
  return pass('第 '+d.second+' 秒两台均用 v'+scene.version+'。断电后核实第 '+d.batch+' 批完整提交，从第 '+first+' 题续跑。');
}
export const judges={receipt:judgeReceipt,capacity:judgeCapacity,release:judgeRelease};
