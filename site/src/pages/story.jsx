import React,{useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {useLocation} from '@docusaurus/router';
import {Icon,numerals,pad} from '../academy/common';
import {useCurriculum} from '../academy/useCurriculum';
import {recordAttempt} from '../academy/learning';
import {equip} from '../academy/world/progress';
import StudyResult from '../academy/StudyResult';
import {storyPlan,afterChapter} from '../academy/story/route';
import {letters} from '../academy/story/letters';
import {primers,handover} from '../academy/story/passport';
import Mentor from '../academy/story/Mentor';
import Reply from '../academy/story/Reply';
import '../academy/story/Story.css';

function ChapterList({row,plan}){
  return <nav className="st-route" aria-label="八章目录">
    {plan.rows.map(c=><Link key={c.id} data-chapter={c.id} aria-current={c.id===row.id?'step':undefined}
      to={c.chapter+'#meeting'} data-ready={c.complete}>
      <span>{c.complete?<Icon name="check" size={16}/>:numerals[c.number]}</span>
      <div><b>{c.region.place}</b><small>{c.retry?'待订正':c.complete?'已结章':c.done+' / 5 步'}</small></div>
    </Link>)}
  </nav>;
}

function Next({row,plan}){
  const {next}=row;
  const other=afterChapter(plan,row);
  if(!next)return <Link className="arl-btn st-continue" to={plan.complete?'#ending':other.chapter+'#meeting'}>
    {plan.complete?'接过工坊钥匙':'前往'+other.region.place}<Icon name="arrow" size={17}/></Link>;
  const text=next.retry?'订正 · '+next.label:next.locked?'看解锁条件':{
    lab:row.id==='ferry'?'跟师父划一桨':'去做实验',
    battle:'去'+row.region.place+'过招',reply:'给师父回信',trial:'参加突破考核',work:'去做工程实战',
  }[next.key];
  return <Link className="arl-btn st-continue" to={next.path} data-next={next.key}>{text}<Icon name="arrow" size={17}/></Link>;
}

function Encounter({row,plan,script}){
  const [asking,ask]=useState(false);
  const {region,number,next}=row;
  const done=row.complete&&!row.retry;
  const early=row.id==='peak'&&!plan.complete;
  const close=early?'你已经交出了工坊的设计书。在交钥匙前，再把路上落下的几件事补齐，我们在峰顶见。':script.close;
  const mood=asking||row.retry?'think':done||row.done?'smile':'talk';
  return <>
    <article id="meeting" className="st-scene" style={{'--st-view':region.pos.join('% ')+'%'}}>
      <div className="st-portrait"><Mentor mood={mood}/></div>
      <div className="st-place">
        <div className="st-kicker">第{numerals[number]}章 <i/> {region.place} <i/> <em>{region.skill}</em></div>
        <h2>{script.title}</h2>
        <p>{script.scene}</p>
      </div>
      <div className="st-talk">
        <b>砚舟师父</b>
        <p aria-live="polite">{asking?script.answer:done?close:next.retry?next.detail:row.started?script[next.key]:script.voice}</p>
        <div className="st-chat">
        <button type="button" className="st-ask" aria-expanded={asking} onClick={()=>ask(!asking)}>
          <Icon name={asking?'back':'book'} size={16}/>{asking?'回到师父的嘱托':script.ask}
        </button>
        <Link to={'/tutor/?realm='+region.id}>向师父提问 →</Link>
        </div>
      </div>
    </article>
    <div className="st-target" aria-label="当前任务">
      <div><small>{next?'下一步 · '+next.label:row.region.place+' · 五步已完成'}</small>
        <b>{next?next.title:plan.complete?'八章齐备，可以出师了':'下一站 · '+afterChapter(plan,row).region.place}</b>
        {done&&!early&&<p>{script.bridge}</p>}
        {next&&<p>{next.retry?(next.done?'这一步已通过。订正时会保留原来的成绩。':'上次没有通过。照着师父的提示再试一次。'):next.detail}</p>}
      </div>
      <Next {...{row,plan}}/>
    </div>
  </>;
}

function Guide({row,script,plan}){
  const [lead,...links]=primers[row.id];
  return <section className="st-list" id="tasks">
    <div className="st-heading"><h2>师父的嘱托</h2><span>已完成 {row.done} / 5 步</span></div>
    <p>顺着五步走。做过的实验和通过的考核会自动记上，点开仍可重练。</p>
    <ol>{row.steps.map((step,i)=>{
      const current=row.next===step;
      return <li data-step={step.key} key={step.key} data-state={step.retry?'retry':step.done?'done':current?'current':'later'}>
        <Link to={step.locked?(step.key==='trial'?row.steps[1].path:step.path):step.path}>
          <span className="st-number">{step.done&&!step.retry?<Icon name="check" size={17}/>:pad(i+1)}</span>
          <div><strong>{step.label} · {step.title}</strong>
            <p>{step.retry||step.locked||step.done?step.detail:script[step.key]}</p></div>
          <b>{step.retry?'订正':step.done?'已完成':step.locked?(step.key==='trial'?'先过招':'看条件'):current?'去完成':'去看看'}<Icon name="arrow" size={15}/></b>
        </Link>
      </li>;
    })}</ol>
    <details id="primer" className="st-primer" open={row.next?.key==='trial'||undefined}>
      <summary>考核前，听师父再讲一遍</summary>
      <p>{lead}</p>
      <div>{links.map(([text,path])=><Link key={path} to={path}>{text} →</Link>)}</div>
    </details>
    <details className="st-primer">
      <summary>回看这一章的相遇</summary><p>{script.scene}</p><p>砚舟师父　{script.voice}</p>
      {row.complete&&(row.id!=='peak'||plan.complete)&&<p>{script.close}</p>}
    </details>
  </section>;
}

function Mail({row,world,script,plan}){
  const {id,record,region}=row;
  const [feedback,set]=useState(null);
  const own=world.relics.includes(id),held=world.equipped===id;
  const current=record?.variant??0;
  const start=record?.last?(current+1)%3:current;
  const ready=row.steps[1].done;
  function submit(ok,message,index){
    recordAttempt('letter',id,ok,{message,index});
    set({ok});
  }
  return <section className="st-mail" id="reply" data-for={id}>
    <div className="st-heading"><h2>给师父回信</h2><span>{row.name}</span></div>
    <p>{script.reply}</p>
    <div className="st-tool">
      <div><b>{region.reward} · {held?'佩戴中':own?'已获得':'未获得'}</b>
        <small>{held?'可以启用印记查线索。':own?'佩戴后可用它帮忙查错。':'在'+region.place+'过招可得。也可以独立作答。'}</small></div>
      {own?<button type="button" data-equip={id} onClick={()=>equip(held?'':id)}>{held?'卸下':'佩戴'}{region.reward}</button>:
        <Link to={row.steps[1].path}>去挑战{region.spirit} →</Link>}
    </div>
    {!feedback&&record&&<div className="st-note">上回{record.last?'已通过，换一组试试。':'还差一步。'+record.message}</div>}
    <Reply id={id} variant={start} equipped={world.equipped} onResult={submit} onRestart={()=>set(null)}/>
    {feedback&&<div className="st-mail-end">
      <StudyResult item={'letters.'+id}/>
      {!feedback.ok&&<Link to={'/tutor/?focus=letters.'+id}>听师父讲这封回信 →</Link>}
      {feedback.ok&&ready&&row.next?.key==='trial'&&<p className="st-note">考前提醒　{primers[id][0]}</p>}
      {feedback.ok&&row.complete&&!row.retry&&(id!=='peak'||plan.complete)&&<p className="st-note">砚舟师父　{script.close}</p>}
      {feedback.ok?<Next {...{row,plan}}/>:<Link to={row.steps[0].path} className="arl-link">跟师父重做实验 →</Link>}
      {feedback.ok&&ready&&row.next?.key==='trial'&&<a href="#primer">先补一课</a>}
    </div>}
  </section>;
}

function Ending({world,plan}){
  const base=useBaseUrl('/');
  function download(){
    const root=new URL(base,window.location.origin).href.replace(/\/$/,'');
    const data=handover(plan,world,root);
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([data],{type:'text/markdown;charset=utf-8'}));
    a.download='ai-infra-wendao-letters.md';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  return <section id="ending" className="st-ending" data-graduated={plan.complete}>
    <svg viewBox="0 0 90 90" width="81" height="81" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="5" strokeLinejoin="round" transform="rotate(40 45 45)">
        <rect x="30" y="5" width="30" height="31" rx="9"/><path d="M41 36V81H59V74H50V68H57V61H49V36M45 13L52 20L45 27L38 20Z"/>
      </g>
    </svg>
    <div><h2>{plan.complete?'出师 · 工坊钥匙':'出师信物 · 工坊钥匙'}</h2>
      <p>{plan.complete?'砚舟把钥匙放在你的掌心。往后接手工程故障，记得问清记录从哪里来、改动怎样验证、断电后怎样恢复。':
        '八章走完，师父会把工坊交给你。已完成 '+plan.progress+' / 40 步。剧情练习使用教学数据，八境称号仍由突破考核决定。'}</p>
      <div>
        {plan.complete&&<Link className="arl-btn" to="/challenge/">独立接第一单 <Icon name="arrow" size={16}/></Link>}
        <button type="button" className="arl-link" onClick={download}>下载师徒行记</button>
        <Link to="/growth/">修炼者成长 →</Link><Link to="/progress/#story">回手记 →</Link>
      </div>
    </div>
  </section>;
}

function Journey({plan,requested,world}){
  // Finishing a letter updates the next action without replacing the scene
  // or destroying the feedback the learner is reading.
  const [initial]=useState(plan.next?.id||'peak');
  const row=plan.rows.find(c=>c.id===requested)||plan.rows.find(c=>c.id===initial);
  const script=letters[row.id];
  return <>
    <header className="st-header">
      <h1 className="arl-brush">八境来信</h1>
      <span>山河问道 · 已结 {plan.done}/8 章</span>
      <Link to="/progress/#story"><Icon name="book" size={16}/>修炼手记</Link>
    </header>
    <ChapterList {...{plan,row}}/>
    <Encounter key={row.id} {...{row,plan,script}}/>
    <div className="st-desk">
      <Guide key={'guide-'+row.id} {...{row,script,plan}}/>
      <Mail key={'reply-'+row.id} {...{row,script,world,plan}}/>
    </div>
    <Ending {...{plan,world}}/>
  </>;
}

export default function Story(){
  const {saved,world,temporary}=useCurriculum();
  const browser=useIsBrowser();
  const {search}=useLocation();
  const requested=new URLSearchParams(browser?search:'').get('chapter');
  const plan=storyPlan(saved,world);
  const links=useBrokenLinks();
  for(const id of ['meeting','reply','ending','tasks','primer'])links.collectAnchor(id);
  return <Layout title="师徒同行 · 八境来信" description="AI Infra 江湖第一卷「山河问道」。跟着砚舟师父从问津渡出发，做实验、战灵兽、用法宝回信，从划一桨学到独立接手强化学习系统。">
    <main className="arl-wrap st-page">
      {temporary&&browser&&<p role="alert">浏览器未能保存进度，刷新后记录可能丢失。</p>}
      <Journey key={browser?'ready':'initial'} {...{plan,requested,world}}/>
    </main>
  </Layout>;
}
