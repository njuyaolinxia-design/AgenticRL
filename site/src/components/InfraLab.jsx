import React,{useState} from 'react';
import {slider,Options} from '../academy/StudyTools';
import {roof,modelGB,kvMiB} from '../academy/budget';
const fmt=x=>Number(x.toFixed(3));
function Roof(){
 const [i,change]=useState(64),[b,band]=useState(1600);
 const speed=roof(i,b,320);
 return <>
   {slider('每字节做几次浮点运算',i,change,1,400)}
   {slider('显存带宽',b,band,800,3200,' GB/s',100)}
   <div role="status">分界点 <b>{fmt(320000/b)} FLOP/B</b>，理论上限 <b>{fmt(speed)} TFLOP/s</b>。{speed<320?'先碰到带宽上限，继续增加算力没有帮助。':i*b===320000?'两个上限刚好相等。':'先碰到计算上限，继续增加带宽没有帮助。'}</div>
 </>;
}
function Memory(){
 const [n,set]=useState(8),[p,size]=useState(7),[stage,cut]=useState(3);
 const x=modelGB(p,n,stage);
 return <>
  {slider('参数量',p,size,1,80,' B（十亿）')}
  <p>数据并行组内的卡数</p>
  <Options label="数据并行组内的卡数" value={n} set={set} values={[1,2,4,8,16].map(i=>[i,i+' 卡'])}/>
  <Options label="分片范围" value={stage} set={cut} values={[[0,'完全复制'],[1,'ZeRO-1'],[2,'ZeRO-2'],[3,'ZeRO-3']]}/>
  <div role="status">单卡权重 {fmt(x.weights)} GB ＋ 梯度 {fmt(x.gradients)} GB ＋ 优化器及主权重 {fmt(x.optimizer)} GB，合计 <b>{fmt(x.total)} GB</b>。还要另留激活和临时缓冲区。</div>
 </>;
}
function KV(){
 const [n,set]=useState(8),[t,length]=useState(2049),[h,change]=useState(8);
 const x=kvMiB(n,t,h,16);
 return <>
   {slider('并发请求',n,set,1,64,' 条')}
   {slider('每条已缓存长度',t,length,1,8192,' 个词元')}
   <Options label="KV 头数" value={h} set={change} values={[[8,'8 个 KV 头'],[32,'32 个 KV 头']]}/>
   <div role="status">每个词元 {x.perToken/1024} KiB。每条按 16 个一页，分配 {x.allocated} 个位置。缓存共占 <b>{fmt(x.total)} MiB</b>，其中 {fmt(x.waste)} MiB 是末页空位。</div>
 </>;
}
const tools={roof:Roof,memory:Memory,kv:KV};
export default function InfraLab({type}){
 const [key,reset]=useState(0);
 const Tool=tools[type];
 return <section className="infra-lab"><div><b>动手估算</b><button type="button" onClick={()=>reset(key+1)}>恢复初值</button></div><Tool key={key}/></section>;
}
