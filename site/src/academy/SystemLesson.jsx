import React from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import explainSections from '../components/explainSections';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Scene,pad,Icon} from './common';
import {Worked,Pause,Further} from './StudyTools';
import {missions} from './missions.js';
import {systems} from './systems';
import {stages,systemPath} from './path';
import {advanced,advancedPath} from './tracks';
import {syllabus,routeTo} from './curriculum';
import {domains} from './domains';
import PolicyLab from './PolicyLab';
import QueueLab from './QueueLab';
import {MaskLab,TimelineLab,PublishLab} from './SystemLabs';
import SystemCode from './SystemCode';
import Recover from '../components/Recover';

const modules=domains.flatMap(d=>d.modules);
const deeper=['sandbox','objectives','async','observability','hybrid','recovery'];
const trials=[['mill','百工坊'],['lake','明镜湖'],['mill','百工坊'],['kiln','赤炉山'],['gate','云枢关'],['tower','归档塔']];
const nextActions=[
  ['/docs/start/intro/','跟着一次计算器调用拆轨迹'],
  ['/docs/frameworks/uni-agent/intro/','用 Uni-Agent 的正负对照检查这道题的评分器'],
  null,
  ['/docs/frameworks/verl/intro/','换个统计范围，比较同一份日志中的三项小计'],
  ['/map/#m14','拿两个副本练习版本路由'],
  ['/docs/labs/verl-reissue/','对照两个版本的恢复源码'],
];
const vocabulary=[
  ['token','rollout','mask'], ['mean','advantage','gradient'], ['async','rollout'],
  ['inference','gpu','sandbox'], ['vram','policy'], ['checkpoint','batch'],
];
export default function SystemLesson({id}){
  const anchors=useBrokenLinks();
  for(const part of ['case','lab','code','diagnose','further']) anchors.collectAnchor(part);
  const s=systems[id-1], action=nextActions[id-1], [realm,place]=trials[id-1];
  const mission=id===2?missions.find(m=>m.id==='grpo'):missions[id-3];
  const station=syllabus.find(s=>s.work.includes('s'+id));
  const chapter=advanced.find(([slug])=>slug===deeper[id-1]);
  return <Layout title={s.title+' · 系统实战'} description={s.summary}>
    <main className="study-shell arl-wrap">
      <aside className="study-nav" aria-label="系统实战目录">
        <Link to="/systems/" className="arl-link"><Icon name="back" size={17}/>系统实战</Link>
        <ol>{stages.map(([label],i)=><li key={i}><Link to={systemPath(i+1)} aria-current={i+1===id?'page':undefined}><span>{pad(i+1)}</span>{label}</Link></li>)}</ol>
        <Link to="/library/" className="arl-link"><Icon name="book" size={16}/>视频与教材</Link>
      </aside>
      <article className="study-page" key={id}>
        <header className="lesson-head"><div><div className="arl-kicker">系统实战 · {pad(id)} / 06</div><h1>{s.title}</h1><p>{s.summary}</p></div><Scene id={id}/></header>
        <a href="#lab" className="system-start">先动手 · {stages[id-1][0]}实验 <Icon name="arrow" size={17}/></a>
        <nav className="chapter-nav" aria-label="本课导航"><a href="#case">拆例子</a><a href="#lab">做实验</a><a href="#code">跑代码</a><a href="#diagnose">自测</a><a href="#further">选读</a></nav>
        <section className="study-copy">
          {explainSections(s.sections,vocabulary[id-1]).map((v,i)=><React.Fragment key={v.title}><h2>{v.title}</h2><p>{v.body}</p>{i===1&&<div id="case"><Worked example={s.example}/></div>}</React.Fragment>)}
        </section>
        <div id="lab">
          {id===1&&<MaskLab/>}
          {id===2&&<PolicyLab/>}
          {id===3&&<QueueLab/>}
          {id===4&&<TimelineLab/>}
          {id===5&&<PublishLab/>}
          {id===6&&<section><h2>把故障放到 verl 的补发环节</h2><p>以下用另一组四个会话单独演示。恢复后有几份能复用，取决于完成标记。切换开关，对照两次结果。</p><Recover/></section>}
        </div>
        {id===1&&<div className="field-note"><strong>读代码前</strong><Link to="/foundations/#python">逐行看懂 pending 和掩码，试一次回信错配 →</Link></div>}
        {id===2&&<div className="field-note"><strong>从优势到概率</strong><Link to="/foundations/#math">优势是 +0.5，选中它的概率也会加 0.5 吗？ →</Link></div>}
        <SystemCode id={id}/>
        {action&&<div className="field-note"><Link to={action[0]}>{action[1]} →</Link></div>}
        {mission&&<div className="field-note"><Link to={mission.path}>{mission.label} · {mission.title} →</Link></div>}
        <section id="diagnose" className="chapter-diagnose"><h2>你来判断</h2><p>先用自己的话说出原因，再展开核对。</p><Pause item={s.pitfall}/><Pause item={s.transfer} kind="换个条件"/></section>
        {(id===2||id===6)&&<div className="field-note"><Link to="/docs/advanced/sandbox/#receipts">独立排障 · 回执重发后，重新核对覆盖率 →</Link></div>}
        <div className="field-note"><strong>工程进阶</strong><Link to={advancedPath(chapter[0])}>{chapter[1]} →</Link></div>
        <div id="further"><Further refs={s.refs}/></div>
        <Link className="arl-link" to={'/world/?realm='+realm}><Icon name="map" size={17}/>八境历练 · 去{place}试一招 →</Link>
        <div className="lesson-refs"><b>知识目录</b><Link to={routeTo(station.id)+'#steps'}>{station.label} · 学习清单</Link><Link to="/map/#loop">一轮训练怎么运转？</Link>{s.modules.map(n=><Link key={n} to={'/map/#m'+n}>{pad(n)} {modules[n-1].title}</Link>)}</div>
        <nav className="lesson-foot">
          <Link to={id===1?'/systems/':systemPath(id-1)}><Icon name="back" size={18}/>{id===1?'实战目录':'上一节'}</Link>
          <Link to={id===6?'/practice/':systemPath(id+1)}>{id===6?'框架实践':stages[id][0]}<Icon name="arrow" size={18}/></Link>
        </nav>
      </article>
    </main>
  </Layout>;
}
