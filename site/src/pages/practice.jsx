import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import Recover from '../components/Recover';
import {Intro,Icon,Scene,repo,pad} from '../academy/common';

const projects=[
  ['verl','采样重启后，四条回答重做几条？',20,'/docs/frameworks/verl/intro/'],
  ['Uni-Agent','给出一份标准答案，怎样检查判卷人？',18,'/docs/frameworks/uni-agent/intro/'],
  ['TransferQueue','已经写入的数据，现在就能读吗？',7],
  ['Agent Lightning','请求重发会多创建一个任务吗？',20],
  ['rLLM','怎样读懂第一次评估？',9],
  ['AReaL','哪个检查点真的能恢复？',20],
  ['slime','采样后训练中断，能省掉哪一步？',15],
  ['OpenRLHF','一次动作怎样变成奖励？',6],
  ['ROLL','环境卡住时，谁负责结束这一局？',4],
  ['Laminar','掉线的推理副本何时能重新接单？',14],
  ['Belayer','工具执行到一半，文件多写了一次吗？',17],
];
const guide=repo+'/blob/main/LEARNING_PATHS.md?plain=1';
const ranges=[15,38,44,52,58,66,72,80,86,92,98];
export default function Practice(){
 return <Layout title="框架实践" description="用具体问题对照 11 个开源项目的设计，读懂 verl 和 Uni-Agent 的执行和评分流程。">
  <main>
    <Intro title="框架实践" eyebrow="第八篇 · 模块 22">带着同一个问题去读不同实现，看看哪些结论可以用实验验证。</Intro>
    <div className="arl-wrap practice-content">
      <div className="map-start"><strong>第一次看框架源码？</strong>　先用 <Link to="/systems/">系统实战六节课</Link> 画出数据怎样流动，再回来看具体实现。读代码时记下输入、处理和输出，给自己的结论标上源码版本。</div>
      <h2 style={{marginTop:30}}>先从两份答卷开始</h2>
      <div className="pair-guide">{projects.slice(0,2).map(([name,,,url],i)=>
        <Link key={name} to={url}><Scene id={i===0?4:5}/><div><h3>{name}</h3>
          <p>{i===0?'数学题答对了，为什么却得零分？':'用一份正确补丁，检查整套评分流程。'}</p><span>阅读教程 <Icon name="arrow" size={18}/></span></div></Link>)}</div>
      <section className="practice-recover"><div><small>可靠性实验 · 采样恢复</small><h2>有记录就能接着跑吗？</h2>
        <p>四份答卷都留下了笔迹，只有两份正式交卷。试着关掉完成标记，观察同一版 verl 的补发数量。</p>
        <Link to="/docs/labs/verl-reissue/">查看两版源码对照 →</Link></div><Recover/></section>
      <section><h2>11 个项目，一次追问一件事</h2>
        <p>点项目名读入门资料，点模块编号回看原理。前两个项目有站内教程，其余链接指向 GitHub 中对应的学习路径。</p>
        <div className="project-list">{projects.map(([name,question,id,url],i)=><div key={name}>
          {url?<Link to={url}>{name} →</Link>:<a href={guide+'#L'+ranges[i]}>{name} ↗</a>}<span>{question}</span>
          <Link to={'/map/#m'+id}>模块 {pad(id)}</Link></div>)}</div>
        <div className="arl-after"><a href={guide}>完整版学习路径 ↗</a><a href={repo+'/blob/main/CHECKS.md'}>实验环境与验证范围 ↗</a></div>
      </section>
    </div>
  </main>
 </Layout>;
}
