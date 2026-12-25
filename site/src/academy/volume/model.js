import {trainDraws,evalDraws} from './draws.js';

// Replay the Python lab's fixed uniforms, not its predictions. Only update
// after a complete batch. Test draws never participate in the gradient.
export function learn(steps,rate=1){
  const z=[0,0],rows=[];
  let hits=0;
  for(let i=0;i<=steps;i++){
    const ps=z.map(v=>1/(1+Math.exp(-v)));
    const test=evalDraws.filter((r,j)=>(r<ps[j%2])===(j%2===0)).length;
    rows.push({step:i,rock:ps[0],open:ps[1],test,hits});
    if(i===steps)break;
    const delta=[0,0];
    hits=0;
    for(const [j,draw] of trainDraws[i].entries()){
      const scene=j%2,p=ps[scene],turn=draw<p;
      const score=turn===(scene===0)?1:-1;
      if(score>0)hits++;
      delta[scene]+=score*(Number(turn)-p);
    }
    z.forEach((v,j)=>{z[j]=v+rate*delta[j]/16;});
  }
  return rows;
}

export function capacity(length,parallel){
  const pages=Math.ceil(length/16);
  const free=32-8;
  return {pages,free,used:pages*parallel,max:Math.floor(free/pages)};
}

export const middle=xs=>[...xs].sort((a,b)=>a-b)[1];
export function speed(a,b,count){
  const first=middle(a),last=middle(b);
  return {first,last,before:1000*count/first,after:1000*count/last,ratio:first/last};
}
export const samples=[
  {name:'原方案 · 逐条发送',size:128,times:[106,100,97],valid:128,same:true},
  {name:'甲 · 每批合并发送',size:128,times:[80,115,76],valid:128,same:true},
  {name:'乙 · 遇到超时跳过',size:128,times:[56,48,50],valid:96,same:false},
  {name:'丙 · 只测前半段',size:64,times:[32,40,41],valid:64,same:true},
];

// All records are synthetic. Success requires a matching correction, a
// consistent checkpoint, the complete output and a controlled improvement.
export function incident(seed){
  const batch=5+(seed%4),version=batch-1;
  const kind=['duplicate','stale','missing'][seed%3];
  const bad=Math.floor(seed/4)%4+1;
  const make=n=>'B0'+batch+'-0'+n;
  const records=[1,2,3,4].map(n=>({id:make(n),v:version}));
  if(kind==='duplicate')records[bad-1].id=make(bad%4+1);
  if(kind==='missing')records.splice(bad-1,1);
  if(kind==='stale')records[bad-1].v=version-1;
  const base=80+20*(Math.floor(seed/48)%3),fast=base*.8;
  const tests=[
    {type:'loss',valid:96,total:128,time:base/2,matched:false},
    {type:'merge',valid:128,total:128,time:fast,matched:true},
    {type:'half',valid:64,total:64,time:fast/2,matched:true},
  ];
  const start=Math.floor(seed/16)%3;
  const choices=[...tests.slice(start),...tests.slice(0,start)];
  return {batch,kind,version,records,bad:make(bad),base,choices,throughput:128000/fast};
}

export function gradeIncident(t,x){
  if(x.bad!==t.bad||x.issue!==t.kind)
    return [false,'再核对名单、重复编号和实际版本。标出应收却缺少合格回执的那一份。','mill'];
  if(x.fix!==(t.kind==='stale'?'regenerate':'lookup'))
    return [false,'丢回信和用了旧模型需要不同的补救。先确认原件能否使用。','gate'];
  if(x.resume!==t.batch)
    return [false,'快照已经包含上次更新。从第一批尚未提交的数据继续。','tower'];
  if(x.plan!=='merge'||Math.abs(Number(x.throughput)-t.throughput)>.51||!Number.isFinite(Number(x.throughput)))
    return [false,'先找齐 128 条且结果相同的对照，再把毫秒换成秒。','peak'];
  if(x.rollback!=='stop')return [false,'输出一旦不一致，不能只看速度。应先隔离有问题的结果。','bamboo'];
  return [true,'查清 '+t.bad+'，从第 '+t.batch+' 批恢复。合并发送后每秒约 '+Math.round(t.throughput)+' 条，输出一致。'];
}

export function inspectReport(r){
  const fail=error=>({error});
  if(r?.schema!=='wendao.boat.v1'||r.seed!==42)return fail('请导入默认种子 42 的小船报告 report.json。');
  if(r.steps!==8||r.batch!==16||r.version!==8||r.accepted!==128)return fail('应有 8 次更新、每批 16 条、共 128 条合格样本，最终版本应为 v8。');
  if(r.eval_size!==256||r.before!==136||r.after!==220)return fail('固定试航集的结果与参考运行不一致。请核对奖励、更新和评估种子。');
  if(r.faults?.duplicate!=='B03-01'||r.faults?.missing!=='B03-02'||r.faults?.stale!=='B03-03'||r.repaired!==true)
    return fail('第三批的三种异常与修复结果需要重新核对。');
  if(r.resume_equal!==true)return fail('断点续训结果不一致。检查版本、采样位置和参数。');
  const b=r.benchmark;
  const times=arr=>Array.isArray(arr)&&arr.length===3&&arr.every(n=>Number.isFinite(n)&&n>0&&n<1e9);
  if(b?.count!==128||b.same_result!==true||!times(b.baseline_ms)||!times(b.optimized_ms))
    return fail('需要两组各三次耗时、相同的 128 份输入和完全一致的输出。');
  const result=speed(b.baseline_ms,b.optimized_ms,b.count);
  if(!Object.values(result).every(Number.isFinite))return fail('测速数值无效，请重新运行。');
  return {...result,code:r.exercise_passed===true};
}
