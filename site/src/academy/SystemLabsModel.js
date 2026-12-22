// Timings are deliberately small lesson inputs. The real verl log below
// the timeline uses a different workload and different timing categories.
export function schedulePatches({testing='barrier',slots=4,tail=8,card='none'}={}){
  const times=[2,2,2,tail].map(t=>card==='generate'?t/2:t);
  const barrier=testing==='barrier'?Math.max(...times):0;
  const free=Array(slots).fill(0);
  // A, B, C, D are already ordered by arrival. Break ties alphabetically.
  const rows=times.map((generated,i)=>{
    const earliest=Math.min(...free);
    const start=Math.max(generated,barrier,earliest);
    const end=start+4;
    free[free.indexOf(earliest)]=end;
    return {name:'ABCD'[i],generated,start,end};
  });
  const train=Math.max(...free);
  const publish=train+(card==='train'?3:6);
  return {rows,train,publish,finish:publish+2};
}

// Each routing decision reads one snapshot. In 'together' mode eligibility
// changes in one step, even though the replicas load at different times.
const readyAt={甲:2,乙:5};
export function publishSnapshot(second,rule){
  const gate=rule==='together'?Math.max(...Object.values(readyAt)):0;
  return Object.entries(readyAt).map(([name,ready])=>({
    name,ready,loaded:second>=ready,open:second>=Math.max(ready,gate),
  }));
}

export function auditDispatch(snapshot,route,receipt){
  const open=snapshot.filter(r=>r.open).map(r=>r.name);
  if(!route)return '这份请求要求 v8。现在该交给谁？';
  if(route==='wait'){
    if(open.length)return open.join('、')+'已经可以接单。这里假设有空位，排队会多等一段时间。';
    return '判断正确，先排队。当前没有符合发布规则的副本，不能把 v7 当成 v8 用。';
  }
  const replica=snapshot.find(r=>r.name===route);
  if(!replica.loaded)return '拦下请求。'+route+'要到第 '+replica.ready+' 秒才装好 v8。此时派单可能用到旧权重。';
  if(!replica.open)return '拦下请求。'+route+'已装好 v8，但约定要等两个副本都就绪才能放行。';
  if(receipt==='missing')return '暂缓接收。执行端未记录版本，单凭请求成功无法确认使用了 v8。';
  if(receipt==='old')return '隔离这份结果。'+route+'已宣告就绪，执行端却报告 v7，说明就绪后仍用错版本。';
  return '通过。'+route+'的就绪时间、发布规则和执行端实报的 v8 都符合要求。';
}
