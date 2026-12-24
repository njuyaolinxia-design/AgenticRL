import React,{useState} from 'react';
import {useCoaching} from './coach/useCoaching';
import {systemsGuide} from './coach/systems';
import {slider,Options,Worked} from './StudyTools';
import {queueRun} from './simulate';

export default function QueueLab(){
  const [arrivals,produce]=useState(12);
  const [capacity,train]=useState(8);
  const [limit,cut]=useState(null);
  const [seconds,tick]=useState(10);
  const steps=queueRun({seconds,arrivals,capacity,limit});
  const {used,pending,rejected,biggestLag}=steps[seconds-1];
  const total=seconds*arrivals;
  const parts=[[used,'参与更新'],[pending,'仍在排队'],[rejected,'拒收']];
  const {coach,mark}=useCoaching('s3',[arrivals===24 && capacity===8 && limit===1],
    {arrivals,capacity,limit,seconds,used,pending,rejected,biggestLag},systemsGuide);
  return <section className="lab-block learn-block" id="queue">
    <div className="learn-heading"><h2>实验 · 让采样器快一倍</h2><button className="arl-link" onClick={()=>{produce(12);train(8);cut(null);tick(10);}}>重置实验</button></div>
    {coach}
    <p>采样器让 AI 写出答案，训练程序拿答案来学习，用不完的排队等。把「每秒到达」从 12 调到 24，训练仍是每秒 8 份。用上的答案能翻倍吗？再点「最多落后 1 版」，看旧答案去了哪里。</p>
    <div className="tune-grid">
      {slider('每秒到达',arrivals,produce,1,24,' 份')}
      {slider('每秒最多训练',capacity,train,1,24,' 份')}
    </div>
    {slider('观察时长',seconds,tick,1,20,' 秒')}
    <Options label="允许的最大版本差" value={limit} set={cut} values={[[null,'不限制'],[1,'最多落后 1 版'],[0,'只收当前版']]}/>
    <div className="queue-result" role="status">
      <p>共到达 <b>{total}</b> 份，进入更新的样本最多落后 <b>{biggestLag}</b> 版。</p>
      <div className="queue-stack" aria-hidden="true">{parts.map(([n,key])=><i key={key} style={{width:(100*n/total)+'%'}}/>)}</div>
      <div className="queue-key">{parts.map(([n,key])=><span key={key}>{key} <b>{n}</b></span>)}</div>
      <p>{rejected?'拒收就是把版本太旧的答案移出队伍。队伍虽然短了，写这些答案的时间却花掉了。':pending?'新答案来得比训练用得快。下表每一行是 1 秒，看「等候」这一列，数一数每秒多积压几份。':'每秒都能当场取完。继续增加训练容量，也不会凭空产生更多样本。'}</p>
    </div>
    {mark}
    <Worked example={{title:'逐秒核对 · 本秒收到的版本从 0 开始',columns:['秒','版本','拒收','训练','等候','最大差'],rows:steps.map(s=>[s.tick,s.version,s.dropped,s.consumed,s.pending,s.lag]),explain:'每秒先把本版样本入队，过滤超限记录，按先到先取来训练。有样本参与时，秒末发布一版。等候是该秒末积压，最大差只看这一秒参与更新的样本。这里把每份记录当作可独立消费的单位，真实组内训练还得处理缺组。'}}/>
  </section>;
}
