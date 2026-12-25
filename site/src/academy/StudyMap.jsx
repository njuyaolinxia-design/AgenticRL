import {boatPath,stops} from './volume/route';
import {projectProgress} from './verlProject/route';
import {relicPath} from './growth/route';
import ChallengeLink from './challenge/ChallengeLink';
import EngineerLink from './engineer/EngineerLink';
import ProjectLink from './verlProject/ProjectLink';
import React,{useState} from 'react';
import Link from '@docusaurus/Link';
import RealmChart from './RealmChart';
import {Icon,numerals,pad} from './common';
import {dimensions,concept,modules} from './curriculum';
import {advanced,advancedPath} from './tracks';
import {projects} from './projects';
import {moduleQuiz} from './moduleQuiz';
import {recordAttempt} from './learning';
import StudyResult from './StudyResult';
import './StudyMap.css';

function Readings({region}){
  const {frameworks,chapters}=region;
  return <details className="sm-reading">
    <summary>配套阅读 · {chapters.length+frameworks.length||2} 篇</summary>
    {!chapters.length&&!frameworks.length&&<>
      <Link to="/journey/">入门六关 · 从划船到改代码</Link>
      <Link to="/foundations/">预备课 · 第一次读 Python</Link>
    </>}
    {chapters.map(id=><Link key={id} to={advancedPath(id)}>{advanced.find(c=>c[0]===id)[1]}</Link>)}
    {frameworks.map(id=>{
      const [name,question,,path]=projects.find(a=>a[3]==='/docs/frameworks/'+id+'/intro/');
      return <Link key={id} to={path}>{name} · {question}</Link>;
    })}
  </details>;
}

function RoutePanel({area,select,plan}){
  const {recommended}=plan;
  const {id,label,place,number,done,total,next}=area;
  return <section className="sm-panel" data-station={id} aria-live="polite">
    <div className="sm-between">
      <div className="arl-kicker">第{numerals[number]}境<em/>{place}</div>
      <span>完成 {done} / {total} 项</span>
    </div>
    <h2>{label}</h2>
    <p>{area.goal}</p>
    <div className="sm-proof"><b>学完能做什么</b>{area.proof}</div>
    <div className="sm-action">
      {next?<><small>{next.retry?'先订正这道题':'下一步'} · {dimensions[next.kind]}</small>
        <Link className="arl-btn" to={next.path}>{next.title}<Icon name="arrow" size={17}/></Link>
      </>:recommended?<button className="arl-btn" onClick={()=>select(recommended.id)}>本境已完成 · 前往{recommended.place}<Icon name="arrow"/></button>:
        <Link className="arl-btn" to={projectProgress(plan.saved).path}>八境已完成 · 挑战 verl 综合实战<Icon name="arrow"/></Link>}
    </div>
    <div className="sm-between sm-forks">
      <Link to={boatPath(id)} className="arl-link"><Icon name="experiment" size={16}/>小船实验 · {stops.find(s=>s.id===id).label}</Link>
      <a href="#steps" className="arl-link">本境清单 <Icon name="chevron" size={16}/></a>
      <Link to={'/world/?realm='+id} className="arl-link"><Icon name="compass" size={17}/>去{place}历练</Link>
    </div>
  </section>;
}

export function StudyMap({area,plan,select}){
  const {items,counts,done,total,recommended,complete,temporary}=plan;
  const after=items[area.number];
  return <div className="arl-wrap sm-guide" id="route">
    <header className="sm-header">
      <div><h1>知识地图</h1><p>跟着四份代码补丁学强化学习系统（RL Infra），从理解 AI 的一次尝试，到搭建能从故障中恢复的训练平台。</p></div>
      <nav aria-label="地图快捷入口">
        <a href="#loop"><Icon name="refresh" size={17}/>看训练流程</a>
        <a href="#planner"><Icon name="map" size={17}/>查先修</a>
        <a href="#catalog"><Icon name="search" size={17}/>找知识点</a>

      </nav>
    </header>
    {temporary&&<p role="alert" className="sm-warning">浏览器没能保存进度。刷新页面后，本次记录可能丢失。</p>}
    <div className="sm-stage">
      <RealmChart items={items} active={area.id} onSelect={select}/>
      <RoutePanel {...{area,select,plan}}/>
    </div>
    <div className="sm-between sm-legend">
      <span>点地名选境 · 荐 为推荐 · 勾为已完成 · ! 待订正</span>
      {recommended&&area!==recommended?
        <button className="arl-link" onClick={()=>select(recommended.id)}>回到推荐 · {recommended.place} <Icon name="back" size={16}/></button>:
        <span>可自由选学，按编号走能先打好基础。</span>}
    </div>
    <div className="sm-stats" aria-label="八境学习进度">
      <b>全程 {done} / {total}<small><Link to="/progress/">已完成 {complete} 境 · 查手记</Link></small></b>
      {counts.map(c=><div key={c.kind}><span>{c.label}</span> <strong>{c.done}/{c.total}</strong>
        <i aria-hidden="true"><i style={{width:(100*c.done/c.total)+'%'}}/></i></div>)}
    </div>
    <section id="steps" className="sm-steps" aria-labelledby="sm-list-title">
      <div className="sm-between"><h2 id="sm-list-title">{area.place} · 学习清单</h2>
        <a href="#route" className="arl-link">切换境地 <Icon name="map" size={16}/></a></div>
      <p>按顺序做，已完成的可以跳过。自测按最近一次答案计算，实操要通过验收，突破要先打完本境招式。</p>
      <ol>{area.steps.map((x,i)=><li key={x.kind+x.key}>
        <Link to={x.path} data-state={x.done?'done':x.retry?'retry':'open'}>
          <span>{x.done?<Icon name="check" size={16}/>:pad(i+1)}</span>
          <span><small>{dimensions[x.kind]}{x.retry?' · 待订正':x.done?' · 已完成':''}</small>{x.title}</span>
          <Icon name="arrow" size={16}/>
        </Link>
      </li>)}</ol>
      <ProjectLink realm={area.id}/>
      <EngineerLink realm={area.id}/>
      <ChallengeLink realm={area.id}/>
      <Link className="arl-link" to={'/story/?chapter='+area.id}>师徒同行 · {area.place}来信 <Icon name="arrow" size={15}/></Link>
      <Link className="arl-link" to={relicPath(area.id)}><Icon name="seal" size={16}/>{area.region.reward} · 在实战委托中使用<Icon name="arrow" size={15}/></Link>
      <Readings key={area.id} region={area.region}/>
      <div className="sm-bridge">
        <div><b>{after?'下一境为什么学「'+after.label+'」？':'怎样验证自己能独立完成？'}</b>
          <p>{area.handoff}</p></div>
        {after?<button className="arl-link" onClick={()=>select(after.id,true)}>去{after.place} <Icon name="arrow" size={17}/></button>:
          <Link className="arl-link" to="/docs/advanced/capstone/">综合实验 <Icon name="arrow" size={17}/></Link>}
      </div>
    </section>
  </div>;
}

export function Planner({checks,visit,target,set,route}){
  const first=route.find(n=>!checks[n].done);
  return <section className="arl-wrap sm-planner" id="planner">
    <div className="sm-between">
      <div><h2>按目标查先修</h2><p>已有基础？选一个想解决的问题，只看它用得上的知识。</p></div>
      <select aria-label="选择目标知识点" value={target} onChange={e=>set(Number(e.target.value))}>
        <option value="0">选择目标知识点</option>
        {modules.map(m=><option key={m.id} value={m.id}>{pad(m.id)} · {m.title}</option>)}
      </select>
    </div>
    {!target?<div className="sm-targets">{[[12,'一张卡能接几单？'],[15,'旧数据还能用吗？'],[20,'训练中断怎么救？'],[22,'怎么读框架源码？']].map(([id,text])=>
      <button key={id} onClick={()=>set(id)}>{text}</button>)}</div>:
      <div className="sm-path" aria-live="polite">
        <p>{route.length===1?'可以直接学这一项。':'建议先学 '+(route.length-1)+' 项，共用的基础只列一次。'}下面按建议顺序排列，编号对应知识目录。</p>
        <ol>{route.map(id=><li key={id}>
          <a href={'#m'+id} data-step={first===id?'next':id===target?'goal':'other'} onClick={()=>visit(id)}>
            {checks[id].done&&<><Icon name="check" size={15}/><span className="sr-only">已答对</span></>}
            {id===target&&'目标 · '}{pad(id)} {concept(id).title}</a></li>)}</ol>
        {first?<a className="arl-link" href={'#m'+first} onClick={()=>visit(first)}>从{concept(first).title}开始 <Icon name="arrow" size={16}/></a>:
          <strong>这条路线的自测都已答对。试着独立做完{concept(target).title}里的练习。</strong>}
      </div>}
  </section>;
}

export function ModuleTest({id,record,visit,area,path,checks}){
  const [answer,set]=useState(null);
  const q=moduleQuiz[id];
  const chosen=answer!==null;
  const correct=q.correct===answer;
  const pursuing=path.includes(id);
  const sequence=pursuing?path:area.modules;
  const next=sequence.find(n=>n!==id&&!checks[n].done);
  function choose(i){
    if(chosen)return;
    set(i);
    recordAttempt('module','m'+id,q.correct===i,{choice:i});
  }
  return <section id={'test'+id} className="sm-test" aria-label={concept(id).title+'自测'}>
    <div className="sm-between"><b>换个场景试一题</b>
      <small>{record?'已答对 '+record.correct+' / '+record.attempts+' 次':'未作答'}</small></div>
    {pursuing&&<a className="sm-route-name" href="#planner">目标 · {concept(path.at(-1)).title}　{path.filter(n=>checks[n].done).length}/{path.length}</a>}
    <p>{q.prompt}</p>
    {q.choices.map((text,i)=><button key={i} type="button" className="sm-choice" disabled={chosen}
      data-picked={answer===i?(correct?'correct':'wrong'):undefined} onClick={()=>choose(i)}>
      <b>{'ABC'[i]}</b>{text}</button>)}
    {chosen&&<div className="sm-result" data-ok={correct} role="status">
      <strong>{correct?'答对了':'再想一步'}</strong>　{q.feedback[answer]}
      <StudyResult item={'modules.m'+id}/>
      {!correct&&<Link className="arl-link" to={'/tutor/?focus=modules.m'+id}>请师父拆解错题 →</Link>}
      <div className="sm-between">
        <button className="arl-link" onClick={()=>set(null)}><Icon name="refresh" size={16}/>再试一次</button>
        {!correct?<a className="arl-link" href={'#m'+id} onClick={()=>visit(id)}>回看知识点</a>:
          next?<a className="arl-link" href={'#m'+next} onClick={()=>visit(next)}>下一项 · {concept(next).title}<Icon name="arrow" size={16}/></a>:
          pursuing?<a className="arl-link" href="#planner">本条路线已答对 · 查看目标</a>:
          <Link className="arl-link" to={'/map/?realm='+area.id+'#steps'}>回本境清单 <Icon name="arrow" size={16}/></Link>}
      </div>
    </div>}
  </section>;
}
