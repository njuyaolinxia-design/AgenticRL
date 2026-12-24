import React,{useState} from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {useCoaching} from '../academy/coach/useCoaching';
import {infraGuide} from '../academy/coach/infra';
import {slider,Options} from '../academy/StudyTools';
import {roof,modelGB,kvMiB} from '../academy/budget';
const fmt=x=>Number(x.toFixed(3));
function Roof(){
 const [i,change]=useState(64),[b,band]=useState(1600);
 const speed=roof(i,b,320);
 const {coach,mark}=useCoaching('hardware',[i*b>320000],{i,b,speed},infraGuide);
 return <>
   {coach}
   <p>显卡要先搬数据，再用它做算术。保持带宽不变，慢慢拉高第一个滑块，看看什么时候再往右拖也快不起来。</p>
   {slider('每字节做几次浮点运算',i,change,1,400)}
   {slider('显存带宽',b,band,800,3200,' GB/s',100)}
   <div data-aim="result" role="status">分界点 <b>{fmt(320000/b)} FLOP/B</b>，理论上限 <b>{fmt(speed)} TFLOP/s</b>。{speed<320?'先碰到带宽上限，继续增加算力没有帮助。':i*b===320000?'两个上限刚好相等。':'先碰到计算上限，继续增加带宽没有帮助。'}</div>
   {mark}
 </>;
}
function Memory(){
 const [n,set]=useState(8),[p,size]=useState(7),[stage,cut]=useState(3);
 const x=modelGB(p,n,stage);
 const {coach,mark}=useCoaching('parallel',[0,1].map(k=>stage===k && n===8 && p===7),{p,n,stage,x},infraGuide);
 return <>
  {coach}
  <p>把显存想成每张卡的背包。先点「完全复制」，每张卡都背一整套。再点 ZeRO-1，让大家分担优化器和主权重。哪一笔变小了？</p>
  {slider('参数量',p,size,1,80,' B（十亿）')}
  <p>数据并行组内的卡数</p>
  <Options label="数据并行组内的卡数" value={n} set={set} values={[1,2,4,8,16].map(i=>[i,i+' 卡'])}/>
  <Options label="分片范围" value={stage} set={cut} values={[[0,'完全复制'],[1,'ZeRO-1'],[2,'ZeRO-2'],[3,'ZeRO-3']]}/>
  <div data-aim="result" role="status">单卡权重 {fmt(x.weights)} GB ＋ 梯度 {fmt(x.gradients)} GB ＋ 优化器及主权重 {fmt(x.optimizer)} GB，合计 <b>{fmt(x.total)} GB</b>。还要另留激活和临时缓冲区。</div>
  {mark}
 </>;
}
function KV(){
 const [n,set]=useState(8),[t,length]=useState(2048),[h,change]=useState(8);
 const block=16;
 const x=kvMiB(n,t,h,block);
 const occupied=block-(x.allocated-t);
 const {coach,mark}=useCoaching('inference',[t===2049],{n,t,h,block,x},infraGuide);
 return <>
   {coach}
   <p>一个词元占一格，每页 16 格。点「多 1 个词元」，看最后一页。只多写一格，为什么要多留一整页的空间？</p>
   {slider('并发请求',n,set,1,64,' 条')}
   {slider('每条已缓存长度',t,length,1,8192,' 个词元')}
   <Options label="比较分页边界" value={t} set={length} values={[[2048,'回到 2048'],[2049,'多 1 个词元（2049）']]}/>
   <Options label="KV 头数" value={h} set={change} values={[[8,'8 个 KV 头'],[32,'32 个 KV 头']]}/>
   <div className="kv-last" aria-hidden="true">
     <span>每条请求的第 {x.allocated/block} 页</span>
     <span>已用 {occupied} 格，空 {block-occupied} 格</span>
     <div>{Array.from({length:block},(_,i)=><i key={i} className={i<occupied?'filled':''}/>)}</div>
   </div>
   <div data-aim="result" role="status" aria-atomic="true">每个词元 {x.perToken/1024} KiB。每条请求占 {x.allocated/block} 页，每页 {block} 格，末页用掉 {occupied} 格。
     {n} 条请求共分配 <b>{fmt(x.total)} MiB</b>，实际使用 {fmt(x.total-x.waste)} MiB，空位占 <b>{fmt(x.waste)} MiB</b>。
   </div>
   {mark}
 </>;
}
const tools={roof:Roof,memory:Memory,kv:KV};
export default function InfraLab({type}){
 useBrokenLinks().collectAnchor('lab');
 const [key,reset]=useState(0);
 const Tool=tools[type];
 return <section className="infra-lab" id="lab"><div><b>动手估算</b><button type="button" onClick={()=>reset(key+1)}>恢复初值</button></div><Tool key={key}/></section>;
}
