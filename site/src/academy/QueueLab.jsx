import React,{useState} from 'react';
import LabMark from './LabMark';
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
  return <section className="lab-block learn-block" id="queue">
    <div className="learn-heading"><h2>实验 · 让采样器快一倍</h2><button className="arl-link" onClick={()=>{produce(12);train(8);cut(null);tick(10);}}>重置实验</button></div>
    <p>先把采样从 12 调到 24。训练端保持每秒 8 份。参与更新的份数能翻倍吗？再把版本差限制为 1，看看哪部分样本消失了。</p>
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
      <p>{rejected?'拒收发生在取样前。队伍短了，一部分已经花算力生成的样本也用不上了。':pending?'训练端来不及消费。观察表中“等候”的增长与版本差，区分堆了多少和等了多久。':'每秒都能当场取完。继续增加训练容量，也不会凭空产生更多样本。'}</p>
    </div>
    <LabMark id="s3" checks={[arrivals===24 && capacity===8 && limit===1]}/>
    <Worked example={{title:'逐秒核对 · 本秒收到的版本从 0 开始',columns:['秒','版本','拒收','训练','等候','最大差'],rows:steps.map(s=>[s.tick,s.version,s.dropped,s.consumed,s.pending,s.lag]),explain:'每秒先把本版样本入队，过滤超限记录，按先到先取来训练。有样本参与时，秒末发布一版。等候是该秒末积压，最大差只看这一秒参与更新的样本。这里把每份记录当作可独立消费的单位，真实组内训练还得处理缺组。'}}/>
  </section>;
}
