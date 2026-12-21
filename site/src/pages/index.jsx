import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import Recover from '../components/Recover';

const repo='https://github.com/njuyaolinxia-design/AgenticRL';
const guides=[
 {id:'verl',name:'verl',meta:'01  /  模型训练',title:'给三份数学答案打分',copy:'明明算对了，为什么还是零分？亲手运行评分函数，读懂第一条训练日志。'},
 {id:'uni-agent',name:'Uni-Agent',meta:'02  /  智能体任务',title:'用标准答案检查评分器',copy:'把一道修代码的题交给程序，看看如何区分模型答错和运行环境出错。'}
];

function Icon({kind}){
  return <svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind==='verl'?<><path d="m4 16 20-10 20 10-20 10z" fill="currentColor" fillOpacity=".12"/><path d="m5 24 19 10 19-10M5 32l19 10 19-10"/></>:<><rect x="5" y="13" width="38" height="27" rx="8" fill="currentColor" fillOpacity=".1"/><path d="M24 13V8m-9 16h.1M33 24h.1M19 32h10M2 23v6m44-6v6"/><circle cx="24" cy="6" r="2.5"/><path d="M15 23v3m18-3v3"/></>}
  </svg>
}

export default function Home(){
  return <Layout title="从零开始学智能体强化学习" description="零基础中文教程。看懂 verl 训练和 Uni-Agent 评分，跟着四份答卷模拟训练中断。">
    <main className="home">
      <div className="heroBand">
        <div className="bookWidth introGrid">
          <div className="pitch">
            <div className="eyebrow"><i/>智能体强化学习 · 中文入门</div>
            <h1>从一道题开始，<br/>读懂 <span>Agentic RL<svg viewBox="0 0 286 13" preserveAspectRatio="none" aria-hidden="true"><path d="M2 11Q115 -4 283 6Q168 5 2 13Z" fill="currentColor"/></svg></span></h1>
            <p>跟着模型做一道题，看它怎么尝试、怎么得到反馈，再亲手试试训练中断后，哪些答案还能用。</p>
            <div className="actions">
              <Link className="blueAction" to="/docs/start/intro/">开始第一课 <span>→</span></Link>
              <Link className="quietAction" to="/docs/labs/verl-reissue/">动手做实验</Link>
            </div>
          </div>
          <Recover compact/>
        </div>
      </div>
      <div className="bookWidth homeBody">
        <div className="blockHead"><h2>框架入门</h2><Link href={repo+'/blob/main/LEARNING_PATHS.md'}>11 个项目的学习路线 ↗</Link></div>
        <div className="classes">
          {guides.map(g=><Link key={g.id} to={'/docs/frameworks/'+g.id+'/intro/'} className={'lesson '+g.id}>
            <div className="lessonTop"><Icon kind={g.id}/><div><small>{g.meta}</small><h3>{g.name}</h3></div><span className="diagonal">↗</span></div>
            <strong>{g.title}</strong><p>{g.copy}</p>
          </Link>)}
        </div>
        <div className="blockHead"><h2>技术博客</h2><Link to="/blog/">所有文章 →</Link></div>
        <Link className="feature" to="/blog/why-rollouts-repeat/">
          <span>2026.12.21</span><div><h3>轨迹已经存下来了，为什么还要重跑？</h3><p>两版 verl、四份电子答卷，以及一条不能省略的交卷记录。</p></div><b>→</b>
        </Link>
      </div>
    </main>
  </Layout>
}
