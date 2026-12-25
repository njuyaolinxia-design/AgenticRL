import Companion from '../academy/story/Companion';
import React,{useRef,useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useLocation} from '@docusaurus/router';
import {Icon,pad} from '../academy/common';
import Term from '../components/Term';
import {routeTo} from '../academy/curriculum';
import {byId} from '../academy/world/regions';
import {recordAttempt} from '../academy/learning';
import {useLearning} from '../academy/useLearning';
import StudyResult from '../academy/StudyResult';
import {commissions} from '../academy/growth/route';
import ChallengeLink from '../academy/challenge/ChallengeLink';
import {challengeProgress,challengeUrl} from '../academy/challenge/route';
import {engineerProgress,logbook} from '../academy/engineer/route';
import {Duty,Memory} from '../academy/engineer/Incidents.jsx';
import {Distributed,AsyncSampling} from '../academy/engineer/Parallel.jsx';
import Design from '../academy/engineer/Design.jsx';
import ReplayLog from '../academy/engineer/ReplayLog.jsx';
import '../academy/engineer/Engineer.css';

const lessons={duty:Duty,memory:Memory,distributed:Distributed,async:AsyncSampling,design:Design};

function Banner({plan,current}){
  return <>
    <header className="eng-hero">
      <div className="arl-kicker">加法助手实战<em/>第二阶段 · 跟练</div>
      <h1>RL Infra 工程师路线</h1>
      <p>接手加法助手的训练系统。先排查两张真实工单，再给多台机器分配任务，最后演练掉线恢复。</p>
      <div className="eng-row">
        <Link to="/progress/#engineer"><Icon name="book" size={17}/> 修炼手记 · {plan.done}/5</Link>
        <a href="#portfolio"><Icon name="seal" size={17}/> 工程实践记录</a>
      </div>
    </header>
    <nav className="eng-stations" aria-label="工程师成长路线">
      {plan.rows.map(s=><Link key={s.id} to={s.path+'#task'} data-id={s.id}
        aria-label={s.number+' · '+s.label+' · '+s.status} aria-current={s===current?'step':undefined} data-state={s.retry?'retry':s.passed?'passed':'open'}>
        <span>{s.passed&&!s.retry?<Icon name="check" size={18}/>:pad(s.number)}</span>
        <div><b>{s.label}</b><b aria-hidden="true">{s.short}</b><small>{s.status}</small></div>
      </Link>)}
    </nav>
  </>;
}

function Support({step,plan}){
  return <aside className="eng-side" aria-label="配套练习">
    <section>
      <h3>这站要交什么？</h3>
      <p>{step.proof}</p>
      <Link to={step.guide}><Icon name="book" size={16}/> 补一课 · {step.reading}</Link>
      <Link to={step.practice}><Icon name="experiment" size={16}/> {step.exercise}</Link>
    </section>
    <section><h3>带回八境</h3>
      {step.realms.map(id=><div key={id}>
        <Link to={routeTo(id)}><Icon name="map" size={16}/> {byId(id).place} · {byId(id).skill}</Link>
        <Link to={'/world/?realm='+id}>挑战{byId(id).spirit} <Icon name="arrow" size={15}/></Link>
      </div>)}
    </section>
    <section><h3>从哪儿开始？</h3>
      <p>第一次接触训练，可以先<a href="#primer">看一分钟导读</a>。按顺序做完五站，手机就够用。电脑实验选做。</p>
      <Link to="/projects/verl/">回到 verl 实战 · 训练加法助手 <Icon name="arrow" size={16}/></Link>
      {plan.next&&plan.next!==step&&<Link to={plan.next.path+'#task'}>接着做 · {plan.next.label} <Icon name="arrow" size={16}/></Link>}
    </section>
  </aside>;
}

function NextCase({ticket,primary=false}){
  return <Link className={primary?'eng-submit eng-next':undefined}
    to={ticket?ticket.path+'#board':challengeUrl+'#review'}>
    {ticket?'独立挑战 · '+(ticket.retry?'订正':'')+ticket.label:'四案已结 · 回看值班记录'}
    <Icon name="arrow" size={16}/>
  </Link>;
}

function Station({step,plan,ticket}){
  const unlock=commissions.find(t=>t.station===step.id);
  const {id,number,record}=step;
  const Lesson=lessons[id];
  const [submitted,show]=useState(null);
  const feedback=useRef(null);
  function grade(ok,message){
    recordAttempt('station',id,ok,message);
    show({ok,message});
    requestAnimationFrame(()=>{
      const box=feedback.current;
      if(!box)return;
      box.focus({preventScroll:true});
      box.scrollIntoView({block:'nearest'});
    });
  }
  return <article className="eng-work" data-station={id}>
    <div className="arl-kicker">第 {number} 站<em/>{step.label}</div>
    <h2>{step.title.split('，').map((clause,i,parts)=><span key={i}>{clause}{i<parts.length-1&&'，'}</span>)}</h2>
    <p>{step.bridge}</p>
    <div className="eng-terms">点开看词义{step.terms.map(t=><Term key={t} id={t}/>)}</div>
    {record&&!submitted&&<div className="eng-note eng-previous">
      <strong>{step.retry?'上次待订正':'上次已通过'}</strong>　{record.message||record.proof||step.hint}
      {step.passed&&!step.retry&&(plan.next?<Link to={plan.next.path+'#task'}>继续 · {plan.next.label} →</Link>:
        <NextCase ticket={ticket}/>)}
    </div>}
    {id==='design'&&<details className="eng-notes">
      <summary>设计前，带上前四站的记录</summary>
      <p>把验证方法带到新系统里。这里换了设备和题目长度，需要重新算容量与时间。</p>
      {plan.rows.slice(0,4).map(s=><p key={s.id}><Link to={s.path+'#task'}>{s.label} · {s.status}</Link>　{s.record?.message||s.record?.proof||s.hint}</p>)}
    </details>}
    {!submitted&&<Companion stage="work" activity={'engineer.'+id}/>}
    <Lesson onGrade={grade}/>
    {submitted&&<section ref={feedback} tabIndex={-1} className="eng-result" role="status" data-ok={submitted.ok}>
      <h3>{submitted.ok?'上次提交已通过':'这次还差一步'} · {step.label}</h3>
      <p>{submitted.message}</p>
      {submitted.ok&&unlock&&<Link to={unlock.path}>可接取实战委托 · {unlock.title} →</Link>}
      <StudyResult item={'engineer.'+id}/>
      <Companion stage="work" activity={'engineer.'+id} help={!submitted.ok}/>
      <div className="eng-row">
        {submitted.ok?plan.next?<Link className="eng-submit eng-next" to={plan.next.path+'#task'}>
          {plan.next.retry?'回去订正':'继续'} · {plan.next.label} <Icon name="arrow" size={17}/></Link>:
          <><NextCase ticket={ticket} primary/><a href="#portfolio">五站已通过 · 查看记录</a></>:
          <a className="eng-action" href="#task">回到本题检查</a>}
        <Link to="/progress/#engineer">查看手记 <Icon name="arrow" size={16}/></Link>
      </div>
    </section>}
    {id==='duty'&&<ReplayLog/>}
  </article>;
}

function Portfolio({plan}){
  const {siteConfig:{baseUrl,url}}=useDocusaurusContext();
  return <section className="eng-block eng-portfolio" id="portfolio">
    <div className="eng-row">
      <h2>工程实践记录</h2>
      {plan.started&&<a className="eng-action" download="rl-infra.md"
        href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(logbook(plan,url+baseUrl.replace(/\/$/,'')))}>
        <Icon name="book" size={17}/> 下载记录 · Markdown</a>}
    </div>
    <p>{plan.complete?'五站都曾通过。':'已通过 '+plan.done+' / 5 站。'}提交后可以下载当前进度与真机验证清单。每站保留最近通过的方案和待订正的原因，架构设计书请在第五站单独下载。</p>
    <ol>{plan.rows.map(s=><li key={s.id} data-retry={s.retry}>
      <Link to={s.path+'#task'}>{pad(s.number)}　{s.label}</Link>
      <span>{s.record?.message||s.record?.proof||s.proof}</span>
      <strong>{s.status}</strong>
    </li>)}</ol>
    <div className="eng-row">
      {plan.next&&<Link to={plan.next.path+'#task'}>{plan.next.retry?'订正':'下一站'} · {plan.next.label} →</Link>}
      <Link to="/docs/advanced/capstone/">有双卡环境？验证真实的 verl 训练 →</Link>
    </div>
    <p className="eng-muted">作答和复习日期保存在本浏览器。通过一站可完成今日「知」，补练不会增加八境道印。这里用公开工单和教学模拟练习，实机性能要在自己的设备上测量。</p>
  </section>;
}

export default function Engineer(){
  const links=useBrokenLinks();
  for(const id of ['task','primer','portfolio'])links.collectAnchor(id);
  const saved=useLearning();
  const plan=engineerProgress(saved);
  const {search}=useLocation();
  const browser=useIsBrowser();
  const query=new URLSearchParams(browser?search:'');
  // Keep the selected exercise mounted even when a grade changes the recommendation.
  const step=plan.rows.find(s=>s.id===query.get('station'))||plan.rows[0];
  return <Layout title="RL Infra 工程师路线" description="通过真实 verl 工单，学习故障值班、显存排查、分布式调优和异步采样，设计一套可恢复的训练系统。">
    <main className="arl-wrap eng-page">
      <Banner plan={plan} current={step}/>
      {saved.temporary&&<p role="alert">浏览器存储不可用，离开前请下载实践记录。</p>}
      <details id="primer" className="eng-primer">
        <summary>零基础先读 · 用一分钟看懂一次训练</summary>
        <p>模型收到 17 + 51，调用工具算出 68，再写下最终答案。评分程序只看交上来的文字。它给出的分数会影响下一次训练，判错就可能教错。</p>
        <p>把这件事放大。很多显卡同时写答案，另一些显卡根据分数调整模型。答卷太长会放不下，分得不均要互等，写得太快又可能用上旧版本。负责这些设备和流程的工作就是 RL Infra。</p>
        <p>先读证据，亲手改变一个条件，再提交你的判断。五站可以自由切换。工单来自不同的历史环境，各站的实验都有自己的设备条件。</p>
      </details>
      <div id="task" className="eng-layout">
        <Station key={step.id} step={step} plan={plan} ticket={challengeProgress(saved).next}/>
        <Support step={step} plan={plan}/>
      </div>
      <Portfolio plan={plan}/>
      <ChallengeLink/>
    </main>
  </Layout>;
}
