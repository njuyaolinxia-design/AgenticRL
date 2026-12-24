import React from 'react';
import Link from '@docusaurus/Link';
import {Icon} from './common';
import {dateLabel,intervals} from './studyClock.js';
import {kinds} from './journal.js';
import {ranks} from './world/regions.js';
import QuickReview from './QuickReview';
import './Training.css';

function Today({plan,select}){
  const {day,goals,today,strand,reading,due,newTask}=plan;
  const complete=today.count===3;
  return <>
    <div className="ct-week">
      <div>
        <h3>{complete?'今日圆满':'今日三课'}<small>{day?dateLabel(day):''}</small></h3>
        <p>{complete?'已盖勤修印。':'集齐三课，盖勤修印。'}<span>连续 <b>{today.streak}</b> 天 · 累计 <b>{today.total}</b> 天</span></p>
      </div>
      <ol aria-label="最近七天修炼记录">{today.week.map((entry,i)=>
        <li key={entry.day} data-count={entry.count} aria-current={i===6?'date':undefined}
          title={dateLabel(entry.day)+' 完成 '+entry.count+' / 3'}>
          <span>{i===6?'今天':day?new Date(entry.day*86400000).getUTCDate()+'日':'—'}</span>
          <b aria-hidden="true">{entry.count===3?'勤':entry.count||'·'}</b>
          <span className="sr-only">完成 {entry.count} 项</span>
        </li>
      )}</ol>
    </div>
    <div className="ct-focus">
      <div><b>今日主题 · {strand.title}</b><p>{strand.prompt}</p></div>
      <Link to={reading}>看讲解 <Icon name="arrow" size={15}/></Link>
    </div>
    <div className="ct-cards">{goals.map(({key,stamp,title,rule,done,task,review})=>
      <Link key={key} to={task.path} className="ct-task" data-slot={key} data-done={done}>
        <span className="ct-seal" aria-hidden="true">{stamp}</span>
        <div>
          <strong>{title}<small>{done?'已完成':review?'到期复习':rule}</small></strong>
          <span>{task.title}</span>
        </div>
        <Icon name={done?'check':'arrow'} size={18}/>
      </Link>)}</div>
    <div className="ct-links">
      {newTask&&newTask.id!==goals[0].task.id&&<Link to={newTask.path}>主线 · {newTask.title} <Icon name="arrow" size={15}/></Link>}
      {due.length>0&&<button type="button" onClick={()=>select('review')}>温故 · {due.length} 项待练 <Icon name="arrow" size={15}/></button>}
    </div>
    <p className="ct-note">{complete?'今天的三课已完成，还可以按自己的节奏继续学。':'每项完成一次即可，每天按本机时间零点更新。主线随时可学，复习日也能继续新课。'}</p>
  </>;
}

function Reviews({plan}){
  const {due,upcoming}=plan;
  const list=items=><ol className="ct-queue">{items.map(t=>
    <li key={t.group+t.id}><Link to={t.path}>
      <div><small>{kinds[t.group]||'突破考核'} · {t.wrong?'等待订正':'间隔 '+intervals[t.review.stage]+' 天'}</small>
        <b>{t.title}</b></div>
      <span data-urgent={t.wrong||t.review.due<=plan.day}>{t.reviewLabel} <Icon name="arrow" size={16}/></span>
    </Link></li>
  )}</ol>;
  return <div className="ct-pane ct-review">
    <h3>间隔复习 <small>{due.length?'今天待练 '+due.length+' 项':'今天没有到期项目'}</small></h3>
    <p>术语、课程题、知识地图自测、项目验收、工程师路线、独立挑战、实战委托、师徒回信、师父随堂练、带练复盘、独立交付和破招首次答对，明天再练。到期答对后依次间隔 3、7、14、30 天。提前练习不推迟日期。考核错题也会安排复习，订正后次日再测。</p>
    <QuickReview key={plan.day} due={due}/>
    {due.length>0&&list(due.slice(0,4))}
    {due.length>4&&<details><summary>展开另外 {due.length-4} 项待练</summary>{list(due.slice(4))}</details>}
    {upcoming.length>0&&<><h4>接下来 <small>共 {upcoming.length} 项</small></h4>{list(upcoming.slice(0,4))}
      {upcoming.length>4&&<details><summary>查看其余 {upcoming.length-4} 项</summary>{list(upcoming.slice(4))}</details>}
    </>}
    {!due.length&&!upcoming.length&&<p className="ct-empty">还没有复习安排。<Link to="/glossary/?test=action#action">试一道「动作」小测</Link>，从这次作答开始安排复习。</p>}
  </div>;
}

function Exams({world,plan}){
  const {passed,level,floor}=world;
  const {exams,goal}=plan;
  return <div className="ct-pane ct-trials">
    <h3>当前境界 · {level} <small>{goal?'再得 '+goal.need+' 枚道印，晋入'+goal.name:'八境突破 · 大师'}</small></h3>
    <ol className="ct-ranks" aria-label="境界晋升路线">{ranks.map((name,i)=>
      <li key={name} data-reached={i<=Math.max(passed.length,floor)} aria-current={name===level?'step':undefined}>{name}</li>)}</ol>
    <p>破完本境所有招式，获得法宝并开启考核。每轮两道选择题、一道换数字的手算题，全对得一枚道印。每境只授一次，重考不掉级。{floor>passed.length&&'已保留旧版境界，补齐道印后继续晋升。'}</p>
    <div className="ct-exams">{exams.map(t=>
      <Link key={t.id} data-exam={t.id} to={t.path} data-ready={t.ready} data-passed={t.passed}>
        <span className="ct-seal" aria-hidden="true">{t.passed?'印':t.ready?'试':'练'}</span>
        <div><strong>{t.region.place}</strong>
          <small>{t.ready?t.attempts?'最佳 '+t.best+'/3 · 已考 '+t.attempts+' 次':t.region.skill:'还差 '+(t.region.moves.length-world.scores[t.id])+' 招'}</small>
        </div>
        <b>{t.passed?'已突破':t.ready?'去考核':'去破招'} <Icon name="arrow" size={15}/></b>
      </Link>
    )}</div>
    {passed.length===8&&<p className="ct-empty"><Link to="/projects/verl/">八枚道印已齐，去做一轮完整的 verl 实验 →</Link></p>}
  </div>;
}

export default function Training({world,plan,view,select}){
  const tabs=[['daily','今日修炼',plan.today.count+'/3'],['review','间隔复习',plan.due.length+' 项'],['trials','突破考核',world.passed.length+'/8']];
  const current=['trials','review'].includes(view)?view:'daily';
  return <section className="ct-board" id="training" aria-label="修炼安排">
    <div className="ct-tabs" role="group" aria-label="修炼项目">{tabs.map(([id,label,count])=>
      <button type="button" key={id} aria-pressed={id===current} data-tab={id}
        onClick={()=>select(id)}>{label}<span>{count}</span></button>
    )}</div>
    {current==='review'?<Reviews plan={plan}/>:current==='trials'?<Exams {...{world,plan}}/>:<Today plan={plan} select={select}/>}
  </section>;
}
