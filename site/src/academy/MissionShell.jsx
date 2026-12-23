import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {Icon,Intro,pad} from './common';
import {missions,nextMission} from './missions.js';
import {useLearning} from './useLearning';
import './Missions.css';

export default function MissionShell({id,description,intro,steps,children}){
  const anchors=useBrokenLinks();
  steps.forEach(([key])=>anchors.collectAnchor(key));
  const {evidence}=useLearning();
  const mission=missions.find(m=>m.id===id);
  const next=nextMission(evidence);
  return <Layout title={mission.label+' · '+mission.title} description={description}>
    <main className="mq-page">
      <Intro title={mission.title} eyebrow={mission.label+' · '+mission.place}>{intro}</Intro>
      <nav className="arl-wrap mq-path" aria-label="选择宗门任务">
        {missions.map(m=><Link key={m.id} to={m.path} aria-current={m.id===id?'page':undefined}>
          <span>{pad(m.number)}</span>{m.name}
          {evidence[m.id]&&<><Icon name="check" size={16}/><span className="sr-only">已通过</span></>}
        </Link>)}
      </nav>
      <div className="arl-wrap study-shell">
        <nav className="study-nav" aria-label="任务步骤">
          <strong>{mission.place} · {mission.skill||'排障'}</strong>
          <ol>{steps.map(([key,name],i)=><li key={key}><a href={'#'+key}><span>{pad(i+1)}</span>{name}</a></li>)}</ol>
          <Link className="arl-link" to="/progress/#evidence"><Icon name="book" size={17}/>实操验收</Link>
        </nav>
        <div>{children}
          <div className="mq-after">
            <Link to={'/map/?realm='+mission.realm} className="arl-link"><Icon name="map" size={16}/>{mission.place}学习清单</Link>
            <span>宗门任务已通过 {missions.filter(m=>evidence[m.id]).length} / {missions.length}</span>
            {!evidence[id]?<a className="arl-link" href="#verify">回到独立验收 <Icon name="arrow" size={17}/></a>:
              next?<Link className="arl-link" to={next.path}>下一单 · {next.name} <Icon name="arrow" size={17}/></Link>:
                <Link className="arl-link" to="/docs/advanced/capstone/">挑战 verl 综合实验 <Icon name="arrow" size={17}/></Link>}
          </div>
        </div>
      </div>
    </main>
  </Layout>;
}
