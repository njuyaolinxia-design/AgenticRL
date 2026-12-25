import React, {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import Link from '@docusaurus/Link';
import {useLearning} from './useLearning';
import {lessons} from './lessons';
import {describeProgress,progressActions,readProgress,serverProgress,subscribeProgress} from './progress.js';
import {lessonToSystem,stages,systemPath} from './path';
import brand from '../../brand.cjs';

export const repo = brand.repository;
export const numerals = '〇一二三四五六七八九';
export const course = id => '/journey/' + id + '/';
export const pad = n => String(n).padStart(2, '0');
const icons = {
  arrow:'M3 12h18m-7-6 7 6-7 6',
  back:'M21 12H3m7 6-7-6 7-6',
  map:'M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  seal:'M4 15h16v4H4zM6 21h12M8 15l2-6-1-3a3 3 0 0 1 6 0l-1 3 2 6',
  book:'M12 6c-3-2-6-2-10-2v14c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v14',
  menu:'M3 5h18M3 12h18M3 19h18',
  close:'m5 5 14 14M5 19 19 5',
  check:'m4 13 5 5L20 6',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon:'M21 14A9 9 0 0 1 10 3a9.1 9.1 0 1 0 11 11Z',
  cube:'m12 2 9 5v10l-9 5-9-5V7Z M3 7l9 5 9-5m-9 5v10',
  chevron:'m6 9 6 6 6-6',
  external:'M6 18 18 6M7 6h11v11',
  search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0m-2 5 6 6',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7 17l3-7 7-3-3 7Z',
  refresh:'M3 5v6h6M4 10a8 8 0 1 1 2 8',
  experiment:'M8 3h8m-6 0v7l-6 9a1.4 1.4 0 0 0 1 2h14a1.4 1.4 0 0 0 1-2l-6-9V3M8 15h8',
  quiz:'M5 20 3 21l1-6L17 2l5 5-13 13Z M14 5l5 5M4 15l5 5',
};
export function Icon({name,size=20}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]}/></svg>;
}

export function useProgress(){
  const value=useSyncExternalStore(subscribeProgress,readProgress,serverProgress);
  return {...describeProgress(value),...progressActions()};
}
export function resumeCourse(id,levels){
  return id?course(id)+(levels[id-1]===1?'#quiz':''):'/systems/';
}
export function Scene({id}){
  return <span className={'arl-scene scene-'+id} style={{backgroundPosition:((id-1)%3*50)+'% '+(id>3?'100%':'0%')}} aria-hidden="true"/>;
}
export function Progress({count}){
  return <div className="arl-progress"><span>已通关 <b>{count}</b> / 6</span><span className="arl-track" aria-hidden="true"><i style={{width:count/6*100+'%'}}/></span></div>;
}
export function Dialog({title,onClose,children,wide=false}){
  const ref=useRef();
  useEffect(()=>{
    const el=ref.current;
    el.showModal();
    const old=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{el.close();document.body.style.overflow=old;};
  },[]);
  return <dialog ref={ref} aria-label={title} className={'arl-dialog'+(wide?' wide':'')}
    onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===ref.current) onClose();}}>
    <div className="arl-modal-inner">
      <button className="arl-icon dismiss" onClick={onClose} aria-label="关闭"><Icon name="close"/></button>
      {children}
    </div>
  </dialog>;
}
// Each collected seal opens a short transfer question before showing the answer.
const reviews=[
  ['智能体看到「文件不存在」，选择新建文件，测试通过得 1 分。哪个信息是动作？',
   '新建文件是动作。报错是它收到的观察，1 分是这次行动之后的奖励。读日志时先看是谁发出了这条消息。'],
  ['两个助手同时修代码。依次收到「1号修改」「2号修改」「1号测试」。哪两条属于1号助手？',
   '第1条和第3条。1号先修改，再测试。第2条虽然挨着第1条，却属于2号助手。'],
  ['模型对一次修复的预期是 0.4，实际得了 1 分。把估计往实际得分挪一半，新估计是多少？',
   '新估计是 0.7。预期与结果相差 0.6，只往结果的方向移动 0.3。奖励记录结果，估值才是下次选择的参考。'],
  ['先读日志得 0 分，下一步修好程序得 1 分。折扣为 0.8，从第一步看，两步合起来值多少分？',
   '回报是 0 ＋ 0.8 × 1 ＝ 0.8。读日志的当下没得分，后面发生的事依然能影响它的回报。'],
  ['同一道题交了三份答案，第一份得 1 分，第二份得 0 分，第三份判分超时。第一份一定比三份的平均分高 2/3 分吗？',
   '只有把第三份计作 0 时才是三分之二。它如果实际得 1，差值只有三分之一。把缺的分数查清楚，才能算三份的平均分。'],
  ['提交 10 个测试，6 个通过、2 个失败、2 个没返回。可以直接说模型的成功率是 75% 吗？',
   '75% 是已有结果的 8 个测试中的通过率。按全部 10 个测试算，最终可能在 60% 到 80% 之间。要同时报告结果覆盖率 80%。']
];
function SealReview({id,onBack,onClose}){
  const [revealed,setRevealed]=useState(false);
  const lesson=lessons[id-1], [prompt,answer]=reviews[id-1];
  const system=lessonToSystem[id-1];
  const title=useRef();
  useEffect(()=>{title.current?.focus();},[]);
  return <div className="seal-review">
    <button className="arl-link" onClick={onBack}><Icon name="back" size={17}/>我的印谱</button>
    <div className="seal-title"><span className="arl-stamp earned">{lesson.scene}印</span>
      <div><small>第{numerals[id]}关 · 温故</small><h2 tabIndex={-1} ref={title}>{lesson.concept}</h2></div>
    </div>
    <p>{prompt}</p>
    <button className="arl-link" aria-expanded={revealed} aria-controls="seal-answer" onClick={()=>setRevealed(!revealed)}>
      {revealed?'收起答案':'翻看答案'}<Icon name="chevron" size={16}/>
    </button>
    <div id="seal-answer" hidden={!revealed}>{answer}</div>
    <div className="seal-links">
      <Link to={course(id)} onClick={onClose}>重读{lesson.scene}</Link>
      <Link to={systemPath(system)} onClick={onClose}>系统实战 · {stages[system-1][0]} →</Link>
    </div>
  </div>;
}
export function Stamps({onClose}){
  const {count,levels,reset,volatile,started}=useProgress();
  const {labs,quizzes}=useLearning();
  const hasRecord=Object.keys(quizzes).some(id=>id.startsWith('j'))||Object.keys(labs).some(id=>id.startsWith('j'));
  const [confirm,setConfirm]=useState(false);
  const [review,choose]=useState(0);
  const grid=useRef(null);
  const showing=levels[review-1]===2;
  useEffect(()=>{if(!showing&&review)choose(0);},[review,showing]);
  return <Dialog title="我的印谱" onClose={onClose}>
    {showing?<SealReview id={review} onBack={()=>{
      choose(0);
      requestAnimationFrame(()=>grid.current?.children[review-1]?.focus());
    }} onClose={onClose}/>:<>
    <div className="stamp-head"><h2 className="arl-brush">我的印谱</h2><Progress count={count}/></div>
    <p>{count===6?'六灯齐明。点任意一枚朱印，换一道题检验自己。':count?'点朱印翻看复习题，点灰印继续闯关。':'每关答对两题，就能点亮一盏灯、收下一枚朱印。点灰印进入课程。'}</p>
    <div className="stamp-grid" ref={grid}>{lessons.map(l=>levels[l.id-1]===2?
      <button type="button" key={l.id} onClick={()=>{
        choose(l.id);setConfirm(false);
      }}>
        <span className="arl-stamp earned">{l.scene}印</span>
        <small>第{numerals[l.id]}关 · 去复习</small>
      </button>:
      <Link to={resumeCourse(l.id,levels)} key={l.id} onClick={onClose}>
        <span className="arl-stamp">{l.scene}印</span>
        <small>第{numerals[l.id]}关 · {levels[l.id-1]?'还差一题':'待点亮'}</small>
      </Link>)}</div>
    {count===6&&<Link className="arl-link seal-done" to="/systems/" onClick={onClose}>进入系统实战 <Icon name="arrow" size={17}/></Link>}
    <div><Link className="arl-link seal-done" to="/growth/" onClick={onClose}><Icon name="compass" size={17}/>修炼者成长 · 法宝、委托与能力</Link></div>
    <div><Link className="arl-link seal-done" to="/progress/" onClick={onClose}><Icon name="book" size={17}/>修炼手记 · 今日任务、复习与突破</Link></div>
    <div><Link className="arl-link seal-done" to="/world/" onClick={onClose}><Icon name="map" size={17}/>{brand.worldName} · 查看八境修炼进度</Link></div>
    <p className="arl-note">{volatile?'浏览器存储不可用。本次仍可学习，刷新后记录可能丢失。':'进度和停靠位置保存在当前浏览器，清除站点数据后会重置。'}</p>
    {confirm?<div className="stamp-reset"><strong>清空六关答题、课内实验、印章、停靠位置及相关复习和今日记录？其他记录与八境法宝保留。</strong><button className="arl-link" onClick={()=>setConfirm(false)}>取消</button><button className="arl-danger" onClick={()=>{reset();setConfirm(false);}}>确认清空</button></div>:
      <button className="arl-link" disabled={!started&&!hasRecord} onClick={()=>setConfirm(true)}><Icon name="refresh" size={16}/> 重新开始</button>}
    </>}
  </Dialog>;
}
export function Intro({title,children,eyebrow='RL INFRA'}){
  return <header className="arl-intro"><div className="arl-wrap">
    <div className="arl-kicker">{eyebrow}</div>
    <h1 className="arl-brush">{title}</h1>
    <div className="arl-intro-text">{children}</div>
  </div></header>;
}
