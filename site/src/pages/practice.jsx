import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import Recover from '../components/Recover';
import {Intro,Icon,Scene,repo,pad} from '../academy/common';

const projects=[
  ['verl','采样重启后，四条回答重做几条？',20,'/docs/frameworks/verl/intro/'],
  ['Uni-Agent','给出一份标准答案，怎样检查判卷人？',18,'/docs/frameworks/uni-agent/intro/'],
  ['TransferQueue','已经写入的数据，现在就能读吗？',7,'/docs/frameworks/transferqueue/intro/'],
  ['Agent Lightning','请求重发会多创建一个任务吗？',20,'/docs/frameworks/agent-lightning/intro/'],
  ['rLLM','怎样读懂第一次评估？',9,'/docs/frameworks/rllm/intro/'],
  ['AReaL','什么时候接新任务？中断后从哪一步恢复？',15,'/docs/frameworks/areal/intro/'],
  ['slime','采样后训练中断，能省掉哪一步？',15,'/docs/frameworks/slime/intro/'],
  ['OpenRLHF','一次动作怎样变成奖励？',6,'/docs/frameworks/openrlhf/intro/'],
  ['ROLL','环境卡住时，谁负责结束这一局？',4,'/docs/frameworks/roll/intro/'],
  ['Laminar','掉线的推理副本何时能重新接单？',14,'/docs/frameworks/laminar/intro/'],
  ['Belayer','工具执行到一半，文件多写了一次吗？',17,'/docs/frameworks/belayer/intro/'],
];
const guide=repo+'/blob/main/LEARNING_PATHS.md?plain=1';

export default function Practice(){
 return <Layout title="框架实践" description="对照 11 个开源项目的源码和离线实验，理解采样、训练、评分和恢复。">
  <main>
    <Intro title="框架实践" eyebrow="第八篇 · 模块 22">11 篇站内教程。先学会判分，再跟着一次采样读懂训练系统。</Intro>
    <div className="arl-wrap practice-content">
      <div className="map-start"><strong>第一次看框架源码？</strong>　先用 <Link to="/systems/">系统实战六节课</Link> 画出数据怎样流动，再回来看具体实现。记录输入、输出和版本号，再换一个条件复测。想动手改代码，可以从<Link to="/missions/verl/">任务六 · 改一处 verl 源码</Link>开始。</div>
      <h2 style={{marginTop:30}}>从判分读到异步采样</h2>
      <div className="pair-guide">{projects.slice(0,2).map(([name,,,url],i)=>
        <Link key={name} to={url}><Scene id={i===0?4:5}/><div><h3>{name}</h3>
          <p>{i===0?'数学题答对了，为什么却得零分？':'用一份正确补丁，检查整套评分流程。'}</p><span>阅读教程 <Icon name="arrow" size={18}/></span></div></Link>)}</div>
      <Link className="async-reading" to="/docs/frameworks/areal/intro/#async-admission">
        <div><small>源码对照 · AReaL 与 verl</small>
          <h3>训练跟不上时，下一条采样请求还该发吗？</h3>
          <p>先算还能接几条任务，再对照两套源码，找出谁让采样等待，谁检查已经生成的样本。</p>
        </div>
        <span>读异步采样 <Icon name="arrow" size={17}/></span>
      </Link>
      <section className="practice-recover"><div><small>可靠性实验 · 采样恢复</small><h2>有记录就能接着跑吗？</h2>
        <p>四份答卷都留下了笔迹，只有两份正式交卷。试着关掉完成标记，观察同一版 verl 的补发数量。</p>
        <Link to="/docs/labs/verl-reissue/">查看两版源码对照 →</Link></div><Recover/></section>
      <section><h2>全部 11 篇站内教程</h2>
        <p>点项目名进入站内教程。先预测结果，再按文中给出的版本和命令验证。点右侧模块回看原理。</p>
        <div className="project-list">{projects.map(([name,question,id,url])=><div key={name}>
          <Link to={url}>{name} →</Link><span>{question}</span>
          <Link to={'/map/#m'+id}>模块 {pad(id)}</Link></div>)}</div>
        <div className="arl-after"><a href={guide}>完整版学习路径 ↗</a><a href={repo+'/blob/main/CHECKS.md'}>实验环境与验证范围 ↗</a></div>
      </section>
    </div>
  </main>
 </Layout>;
}
