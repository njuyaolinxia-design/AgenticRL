import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {useLocation} from '@docusaurus/router';
import {Icon,pad} from '../academy/common';
import {useLearning} from '../academy/useLearning';
import {routeTo} from '../academy/curriculum';
import {byId} from '../academy/world/regions';
import {challengeProgress} from '../academy/challenge/route';
import {cases as first} from '../academy/challenge/first';
import {cases as last} from '../academy/challenge/last';
import Workroom from '../academy/challenge/Workroom';
import '../academy/challenge/Challenge.css';

const content=[...first,...last];

function Briefing({plan,t}){
  return <>
    <header className="ic-banner">
      <div className="arl-kicker">加法助手实战<em/>第三阶段 · 值班</div>
      <h1>工程师独立挑战</h1>
      <p>四张真实的 verl 工单。你来值班，查日志、读源码，用对照实验说服接班人接受你的修复方案。</p>
      <div className="ic-row">
        <Link to="/progress/#challenge"><Icon name="book" size={17}/> 手记 · 已通过 {plan.done}/4</Link>
        <a href="#review"><Icon name="seal" size={17}/>{plan.next?'独立通过 '+plan.solo+'/4':'四案已结 · 回看记录'}</a>
      </div>
    </header>
    <nav className="ic-tickets" aria-label="选择故障工单">
      {plan.rows.map(row=><Link key={row.id} to={row.path+'#board'} data-case={row.id}
        data-status={row.retry?'retry':row.passed?'done':'open'}
        aria-label={'第 '+row.number+' 案 · '+row.label+' · '+row.status} aria-current={row.id===t.id?'step':undefined}>
        <span>{row.solo&&!row.retry?<Icon name="seal" size={19}/>:row.passed&&!row.retry?<Icon name="check" size={18}/>:pad(row.number)}</span>
        <div><b>{row.label}</b><b aria-hidden="true">{row.short}</b><small>{row.record?row.status:row.mode}</small></div>
      </Link>)}
    </nav>
    <details className="ic-intro">
      <summary>第一次接单？看挑战规则</summary>
      <p>从第一案顺着练，也可以跳到任何一案。前两案会给排查步骤，后两案要先自己写出假设。实验在本地推演，上游记录和教学假设在每案的「材料来源」中分开说明。</p>
      <p>每轮可以主动求助三次。只在提交完整方案时计分。答错后可以带着草稿订正。想独立通过，就换一轮新数字，不点求助且首次提交通过。自写文字留给自己对照复盘，系统只核对结构化选择、实验配置和复测结果。</p>
      <p>不用先买显卡。刚接触强化学习，可以先看<Link to="/?guide=1">新手指南</Link>，再沿<Link to="/engineer/">工程师路线</Link>跟做一遍。</p>
    </details>
  </>;
}

function Support({t}){
  const zip=useBaseUrl('/labs/incident-lab.zip');
  return <aside className="ic-side" aria-label="值班说明">
    <section>
      <h3>本轮怎样算通过？</h3>
      <p>{t.question}</p>
      <p>随时可以求助。新一轮不点求助，首次提交就通过，记为独立通过。</p>
      <Link to={t.guide}><Icon name="book" size={16}/> 想先跟做？回工程师路线</Link>
    </section>
    <section><h3>回八境练一练</h3>
      {t.realms.map(id=><div key={id}>
        <Link to={routeTo(id)}><Icon name="map" size={16}/> {byId(id).place} · {byId(id).skill}</Link>
        <Link to={'/world/?realm='+id}>挑战{byId(id).spirit} <Icon name="arrow" size={16}/></Link>
      </div>)}
    </section>
    {t.id==='signal'&&<section>
      <h3>电脑选做 · 重放 96 份答卷</h3>
      <p>项目包附带加法助手的 CPU 训练日志和 Python 脚本。建议交卷后再看修复实现。</p>
      <a download="incident-lab.zip" href={zip}><Icon name="cube" size={16}/> 下载复现实验包</a>
      <details><summary>怎样复现？</summary>
        <p>进入解压出来的 incident 目录，使用 Python 3.10 或更高版本执行下面的命令。</p>
        <pre>python3 punctuation.py pairs-events.jsonl</pre>
        <p>只读复判，不重新训练。如果你在 verl 实战中跑过六步训练，也可以换成自己的完整日志。</p>
      </details>
    </section>}
  </aside>;
}

function Review({plan}){
  return <section className="ic-review" id="review">
    <div className="ic-row">
      <h2>值班记录</h2>
      <Link to="/progress/#challenge">手记与复习 <Icon name="arrow" size={16}/></Link>
    </div>
    <p>{plan.next?'已通过 '+plan.done+' / 4 案':'本轮值班结束。四案全部通过'}，独立通过 {plan.solo} / 4 案。
      换数重练会保留成绩，重置本轮交接单。可以先点开已结案的工单下载留存。</p>
    {plan.rows.map(row=><Link className="ic-ticket-row" key={row.id} to={row.path+'#board'}>
      <span>{pad(row.number)}　{row.label}</span>
      <span>{row.record?.message||row.record?.proof||row.title}</span>
      <b>{row.status}</b>
    </Link>)}
    <p className="ic-muted">草稿和成绩保存在当前浏览器。验收使用教学环境，不会修改上游项目、向外发送方案或判断实际岗位能力。</p>
  </section>;
}

export default function Challenge(){
  const anchors=useBrokenLinks();
  for(const id of ['board','review'])anchors.collectAnchor(id);
  const browser=useIsBrowser();
  const {search}=useLocation();
  const saved=useLearning();
  const plan=challengeProgress(saved);
  const id=new URLSearchParams(browser?search:'').get('case');
  const ticket=plan.rows.find(s=>s.id===id)||plan.rows[0];
  const t={...ticket,...content.find(c=>c.id===ticket.id)};
  return <Layout title="工程师独立挑战" description="从真实 verl 工单出发，独立分析训练日志、定位源码、设计实验并提交修复方案。">
    <main className="arl-wrap ic-page">
      <Briefing {...{t,plan}}/>
      <div className="ic-layout">
        <Workroom key={t.id} t={t} plan={plan} temporary={saved.temporary}/>
        <Support t={t}/>
      </div>
      <Review plan={plan}/>
    </main>
  </Layout>;
}
