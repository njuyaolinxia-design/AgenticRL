import React,{useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {useLocation} from '@docusaurus/router';
import {useCurriculum} from '../academy/useCurriculum';
import {useToday} from '../academy/useToday';
import {Icon} from '../academy/common';
import {advise,itinerary} from '../academy/tutor/advisor';
import {labCatalog} from '../academy/labCatalog';
import {labLink} from '../academy/coach/model';
import {coachLink} from '../academy/tutor/catalog';
import Dialogue from '../academy/tutor/Dialogue';
import '../academy/tutor/Tutor.css';

function Path({plan,minutes,setMinutes}){
  const {row,errors,recall,why,today,training}=plan;
  const tasks=itinerary(plan,minutes);
  const lab=labCatalog.find(t=>t.id===plan.focus?.lab)||row.exercise;
  return <aside className="yt-plan" id="plan" aria-label="个性化修炼安排">
    <div className="yt-between"><h2>师父的安排</h2><Link to="/progress/#training">今日 {today.count}/3 →</Link></div>
    <div className="yt-switch" role="group" aria-label="今天想练多久">{[5,15,30].map(m=>
      <button type="button" key={m} data-minutes={m} aria-pressed={m===minutes} onClick={()=>setMinutes(m)}>{m} 分钟</button>)}</div>
    <p>{why}</p>
    <ol>{tasks.map(({label,title,path},i)=><li key={path}>
      <Link to={path}><span>{i+1}</span><div><small>{label}</small><b>{title}</b></div><Icon name="arrow" size={17}/></Link>
    </li>)}</ol>
    <small>按可用时间选练习量。提交后自动调整。</small>
    <div className="yt-next">
      <b>{row.region.place} · 剧情 {row.done}/5 步</b>
      <progress value={row.done} max="5" aria-label="本章进度"/>
      <Link to={labLink(lab.id)}>师父带练 · {lab.title} →</Link>
      <Link to="/coach/">全部 17 项实验 →</Link>
      <Link to="/projects/verl/#workbench">师父带做项目 · verl →</Link>
      <Link to={row.chapter}>八境来信 · {row.name} →</Link>
    </div>
    <div className="yt-counts">
      <Link to="/progress/?view=weak">本境待订正 {errors.length}</Link>
      <Link to="/progress/?view=review#training">本境到期 {recall.length}</Link>
    </div>
    {training.today.count===3&&<p>今日三课已齐。可以先歇一歇，明天再复习。</p>}
  </aside>;
}

function Overview({plan}){
  const {skills,weak,row}=plan;
  return <section className="yt-overview" aria-labelledby="yt-skills">
    <div className="yt-between"><h2 id="yt-skills">换一境请教</h2>
      <Link to="/progress/#tutor">随堂练记录 →</Link></div>
    <p>数字是本境首次答对的项目数和已作答项目数，不含突破考核。没做过的项目不算错题。</p>
    <div className="yt-skills">{skills.map(({row:c,misses,seen,first,due})=>
      <Link key={c.id} data-realm={c.id} to={'/tutor/?realm='+c.id} aria-current={row.id===c.id?'step':undefined} data-weak={!!misses}>
        <strong>{c.region.place}</strong><small>{seen?'首答 '+first+'/'+seen:'尚未测'}</small>
        <span>{misses?misses+' 项待订正':due?due+' 项待复习':c.region.skill}</span>
      </Link>)}</div>
    {weak.length>0&&<div className="yt-errors">
      <b>逐题请教</b>
      {weak.slice(0,4).map(t=><Link key={t.group+t.id} to={coachLink(t)}>{t.title} →</Link>)}
      {weak.length>4&&<Link to="/progress/?view=weak">全部 {weak.length} 项</Link>}
    </div>}
  </section>;
}

function Classroom({model,day,search}){
  const [minutes,setMinutes]=useState(15);
  const params=new URLSearchParams(search);
  // Keep the current lesson open after scoring, even when the next priority changes.
  const [first]=useState(()=>advise(model,day,params));
  const [realm,pick]=useState(first.row.id);
  const selected=realm===first.row.id?params:new URLSearchParams();
  selected.set('realm',realm);
  const plan=advise(model,day,selected);
  const lesson=plan.row;
  return <main className="arl-wrap yt-page">
    <header className="yt-header">
      <h1 className="arl-brush">砚舟答疑</h1><span>智能师父</span>
      <div><Link to={lesson.chapter}>八境来信</Link><Link to="/progress/#tutor"><Icon name="book" size={16}/>修炼手记</Link></div>
    </header>
    {model.temporary&&<p role="alert">浏览器无法保存进度，离开后本次记录可能丢失。</p>}
    <div className="yt-room">
      <Dialogue {...{plan,first,minutes,setMinutes,pick}}/>
      <Path {...{plan,minutes,setMinutes}}/>
    </div>
    <Overview plan={plan}/>
  </main>;
}

export default function Tutor(){
  const {search}=useLocation();
  const ready=useIsBrowser();
  const day=useToday();
  const model=useCurriculum();
  const links=useBrokenLinks();
  links.collectAnchor('talk');
  links.collectAnchor('plan');
  return <Layout title="智能师父 · 砚舟答疑" description="对照手记拆错题，向砚舟师父提问，做一题会随进度变化的练习，再回八境完成今天的修炼。">
    <Classroom key={ready?search:'static'} {...{model,day}} search={ready?search:''}/>
  </Layout>;
}
