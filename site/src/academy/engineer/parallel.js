// Classroom fixtures. A cost labels a single answer, so each permutation
// preserves the work and its associated training record.
export const initialWork=[8,7,6,5,4,3,2,1];
export const links=[30,60];

export function distribute(work,bandwidth){
  if(!links.includes(bandwidth)||work.length!==initialWork.length||!initialWork.every(n=>work.includes(n)))
    throw new RangeError('请保留全部八份答卷，并选择一种链路。');
  const cards=4;
  // One serialized ring AllReduce of 80 decimal MB per rank.
  const sent=2*(cards-1)/cards*80;
  const sync=sent/bandwidth;
  const loads=Array.from({length:cards},(_,i)=>work[2*i]+work[2*i+1]);
  const last=Math.max(...loads);
  const wait=loads.map(x=>last-x);
  return {sent,sync,loads,wait,last,elapsed:last+sync};
}

export const baseline=distribute(initialWork,links[0]);
const networkOnly=distribute(initialWork,links[1]);
function integer(raw){
  const text=String(raw??'').normalize('NFKC').trim();
  return /^\d{1,3}$/.test(text)?Number(text):null;
}
export function gradeDistribution(work,bandwidth,networkMs){
  const plan=distribute(work,bandwidth);
  const ms=integer(networkMs);
  if(ms===null)return [false,'先填一个整数。保持原顺序，把带宽调到 60 GB/s，看一次更新要多久。'];
  if(ms!==networkOnly.elapsed)return [false,'只换网络时，最晚的卡仍要算 '+baseline.last+' 毫秒。再加上换网后的 '+networkOnly.sync+' 毫秒通信。'];
  if(bandwidth!==links[0])return [false,'换网的时间算对了。本次没有升级预算，请切回 30 GB/s，保留你的配对。'];
  if(plan.wait.some(Boolean)){
    const idle=plan.wait.indexOf(Math.max(...plan.wait));
    return [false,'卡 '+(idle+1)+' 还等了 '+plan.wait[idle]+' 毫秒。把最忙的卡和它互换一份，让每张卡的两数之和相等。'];
  }
  return [true,'重排为 '+plan.loads.map((_,i)=>work.slice(i*2,i*2+2).join('+')).join('、')+'。原网每步 '+baseline.elapsed+' → '+plan.elapsed+' 毫秒，优于只换网的 '+ms+' 毫秒。'];
}

// One generator and one trainer. Tick order is publish, finish generation,
// admit the oldest complete group(s), dispatch one more if there is a permit.
// Both resources are serial internally. Discard is free but creation isn't.
export const windows=[1,2,4];
export const lagLimit=1;
export function pipeline(limit){
  if(!windows.includes(limit))throw new RangeError('请选择同时在途的组数上限。');
  const groups=[],waiting=[];
  let now=0,version=7,writing=null,training=null;
  for(;;now++){
    if(training?.end===now){
      version++;
      training=null;
    }
    if(writing?.ready===now){
      waiting.push(writing);
      writing=null;
    }
    while(!training&&waiting.length){
      const job=waiting.shift();
      job.check=now;
      job.current=version;
      job.lag=version-job.version;
      job.used=job.lag<=lagLimit;
      if(job.used){
        job.end=now+2;
        training=job;
      }
    }
    const occupied=waiting.length+Number(!!training);
    if(!writing&&groups.length<6&&occupied<limit){
      writing={id:groups.length+1,version,start:now,ready:now+1};
      groups.push(writing);
    }
    if(!writing&&!training)break;
  }
  const used=groups.filter(g=>g.used).length;
  return {limit,groups,elapsed:now,used,discarded:groups.length-used,throughput:used/now};
}

export const schedules=windows.map(pipeline);
const serial=schedules[0],eager=schedules.at(-1);
export function gradePipeline(limit,usedGroups,decision){
  const plan=schedules.find(row=>row.limit===limit);
  if(!plan||plan.discarded)return [false,'整批提前做完，却有组过期。减少在途上限，让下一组晚一点开写，赶上新版。'];
  if(plan.elapsed===serial.elapsed)return [false,'没有丢组，但两台机器在轮流等。让下一组在上一组训练时就开写，试试能否更早收工。'];
  if(integer(usedGroups)!==eager.used)return [false,'问题问的是上限 4 组时的结果。切回那一档，数橙色训练条里的组号，跳过被划掉的组。'];
  if(decision!=='discard')return [false,'取用那一刻再检查。用当时的 v14 减去开写时的 v12，写完时的 v13 不参与计算。'];
  return [true,'在途上限选 '+limit+' 组，'+plan.used+' 组全用，'+serial.elapsed+' → '+plan.elapsed+' 秒。放宽到 4 组仅用 '+eager.used+' 组。v12 到 v14 超限，整组隔离。'];
}
