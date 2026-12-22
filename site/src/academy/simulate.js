// Deterministic, tabular environments. A worked example is reproducible without an RNG.
export function crossing({trials=6, gamma=.9, alpha=.5, explore=true}={}) {
  let near=0, far=0, bridge=0;
  const runs=[];
  for(let n=1;n<=trials;n++){
    const tryFar=explore && n%2===0;
    const takeFar=tryFar||far>near;
    const before=takeFar?far:near;
    const target=takeFar?gamma*bridge:.4;
    const after=before+alpha*(target-before);
    if(takeFar){
      far=after;
      bridge+=alpha*(1-bridge);
    } else near=after;
    runs.push({n,takeFar,tryFar,before,target,after,near,far,bridge,best:far>near?'远岸':'近岸'});
  }
  return runs;
}

// One tick = arriving, rejecting expired samples, consuming FIFO, then publishing.
// A version is published only if at least one sample actually contributed.
export function queueRun({seconds=10,arrivals=12,capacity=8,limit=null}={}){
  const backlog=[], steps=[];
  let version=0, used=0, rejected=0, biggestLag=0;
  for(let tick=1;tick<=seconds;tick++){
    for(let i=0;i<arrivals;i++)backlog.push(version);
    const start=backlog.length;
    if(limit!==null)while(backlog.length&&version-backlog[0]>limit)backlog.shift();
    const dropped=start-backlog.length;
    const batch=backlog.splice(0,capacity);
    const lag=batch.length?version-batch[0]:0;
    biggestLag=Math.max(biggestLag,lag);
    used+=batch.length;
    rejected+=dropped;
    steps.push({tick,version,lag,dropped,consumed:batch.length,pending:backlog.length,used,rejected,biggestLag});
    if(batch.length)version++;
  }
  return steps;
}

// One-step binary policy. Both rewards are known, so its exact gradient is available.
export function binaryPolicy({correct,wrong,updates,rate=1}){
  let z=0, p=.5;
  for (let i=0;i<updates;i++) {
    z += rate*p*(1-p)*(correct-wrong);
    p = 1/(1+Math.exp(-z));
  }
  return {p,expected:p*correct+(1-p)*wrong};
}
