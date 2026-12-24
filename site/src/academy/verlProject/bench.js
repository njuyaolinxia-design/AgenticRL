// Controlled classroom timings, in seconds. Phases are non-overlapping
// wall-clock intervals, never a sum of possibly nested profiler spans.
export const phases=['生成回答','等待工具','训练更新','发布参数'];
export const runs=[
  {id:'base',label:'原设置',budget:8192,times:[9.8,10,10.2],parts:[6,1.5,2,.5],correct:45},
  {id:'faster',label:'对照甲',budget:4096,times:[8.1,7.9,8],parts:[4,1.5,2,.5],correct:45},
  {id:'regress',label:'复测乙',budget:4096,times:[7,7.2,6.8],parts:[3,1.5,2,.5],correct:37},
].map(row=>{
  const median=[...row.times].sort((a,b)=>a-b)[1];
  return {...row,median,rate:64/median};
});
export function compare(run){
  const original=runs[0];
  const gain=100*(run.rate/original.rate-1);
  return {gain,keep:gain>=10&&run.correct>=original.correct};
}
export function assessSpeed({bottleneck,rate,gain,a,b}){
  if(bottleneck!==0)return '先查原设置。四段时间互不重叠，哪段占了 10 秒里的 6 秒？';
  if(!same(rate,runs[1].rate))return '甲的三次耗时排好序，取中间那个。用 64 次完整尝试除以这个秒数。';
  if(!same(gain,compare(runs[1]).gain))return '时间缩短的百分比和吞吐提升的百分比不同。请用（甲的吞吐 ÷ 原吞吐 − 1）× 100。';
  if(a!=='keep')return '甲完成的工作量相同，答对数也相同。重新核对它是否达到了 10% 的目标。';
  if(b!=='revert')return '乙虽然更快，答对数却从 45 降到了 37。按这次约定，先回滚再查原因。';
  return '';
}
function same(input,value){
  const text=String(input).trim();
  return /^\d+(?:\.\d+)?$/.test(text)&&Math.abs(Number(text)-value)<1e-6;
}

export const requests=Array.from('ABCDEFGHIJKLMNOP');
export const keyFor=id=>id+':2:0:1';
export const received=Array.from('PHAGJLCKNEDOMFAI');
export function inspect(ids){
  const counts=new Map(requests.map(id=>[id,0]));
  for(const id of ids)counts.set(id,(counts.get(id)||0)+1);
  return {unique:ids.length?new Set(ids).size:0,duplicate:requests.filter(id=>counts.get(id)>1),
    missing:requests.filter(id=>counts.get(id)===0)};
}
export function repair({duplicate,missing,action}){
  const issue=inspect(received);
  if(!issue.duplicate.includes(duplicate))return {error:'重复的编号在回信中出现两次。先看第 3 和第 15 行。'};
  if(!issue.missing.includes(missing))return {error:'对照发出名单，检查哪个编号一次也没出现。同一道题的两次尝试也要分开。'};
  if(action==='zero')return {error:'回信缺失只说明接收端没看到结果，填零会让模型为传输故障承担惩罚。'};
  if(action==='repeat')return {error:'执行端已有原始结果。重新执行会浪费资源，有写入操作时还可能重复扣款。先查原件。'};
  if(action!=='restore')return {error:'请先选择一项处理动作。'};
  const restored=[...new Set(received),missing];
  return {error:'',restored,summary:inspect(restored)};
}

// A deliberately small live benchmark. Time building an index as well as
// using it. Check the result outside the timed region on every round.
const rows=[...requests].reverse().map((id,i)=>[keyFor(id),i+1]);
const keys=requests.map(keyFor);
export function lookup(ids,table,method){
  if(method==='index'){
    const byKey=new Map(table);
    return ids.map(key=>byKey.get(key));
  }
  return ids.map(key=>table.find(row=>row[0]===key)?.[1]);
}
export function measureLookup(method,batches=2000){
  const start=performance.now();
  let total=0;
  for(let n=0;n<batches;n++){
    const values=lookup(keys,rows,method);
    for(const x of values)total+=x;
  }
  const elapsed=performance.now()-start;
  if(total!==batches*136||lookup(keys,rows,method).some((x,i)=>x!==16-i))throw Error('回执查找不一致');
  return elapsed*1000/batches;
}
