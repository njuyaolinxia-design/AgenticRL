import React, {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import Link from '@docusaurus/Link';
import {lessons} from './lessons';

export const repo = 'https://github.com/njuyaolinxia-design/AgenticRL';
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

const key='arl.academy.v1';
const blank='000000';
let local=blank, volatile=false;
const listeners = new Set();
function read() {
  if(!volatile) {
    try { local=window.localStorage.getItem(key)||blank; }
    catch { volatile=true; }
  }
  return /^[012]{6}$/.test(local)?local:blank;
}
function notify(){listeners.forEach(fn=>fn());}
function subscribe(fn){
  listeners.add(fn);
  window.addEventListener('storage',fn);
  return ()=>{listeners.delete(fn);window.removeEventListener('storage',fn);};
}
function write(value){
  local=value;
  if(!volatile) {
    try {window.localStorage.setItem(key,value);}
    catch {volatile=true;}
  }
  notify();
}
export function useProgress(){
  const value=useSyncExternalStore(subscribe,read,()=>blank);
  const levels=[...value].map(Number);
  const count=levels.filter(n=>n===2).length;
  const next=levels.findIndex(n=>n!==2)+1;
  function earn(id, n) {
    const a=[...read()];
    a[id-1]=String(Math.max(Number(a[id-1]),n));
    write(a.join(''));
  }
  return {levels,count,next,earn,reset:()=>write(blank),volatile};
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
export function Stamps({onClose}){
  const {count,levels,reset,volatile}=useProgress();
  const [confirm,setConfirm]=useState(false);
  return <Dialog title="我的印谱" onClose={onClose}>
    <div className="stamp-head"><h2 className="arl-brush">我的印谱</h2><Progress count={count}/></div>
    <p>{count===6?'六印齐了！回看任意一关，或到知识地图继续探索。':'每关答对两题，收下一枚印。点任意印章可进入对应课程。'}</p>
    <div className="stamp-grid">{lessons.map(l=>
      <Link to={course(l.id)} key={l.id} onClick={onClose}>
        <span className={'arl-stamp'+(levels[l.id-1]===2?' earned':'')}>{l.scene}印</span>
        <small>第{numerals[l.id]}关 · {['待启程','已答一题','已通关'][levels[l.id-1]]}</small>
      </Link>)}</div>
    <p className="arl-note">{volatile?'浏览器存储不可用。本次仍可学习，刷新后记录可能丢失。':'答题进度仅保存在当前浏览器，换设备或清除站点数据后不保留。'}</p>
    {confirm?<div className="stamp-reset"><strong>清空本机的答题进度与印章？</strong><button className="arl-link" onClick={()=>setConfirm(false)}>取消</button><button className="arl-danger" onClick={()=>{reset();setConfirm(false);}}>确认清空</button></div>:
      <button className="arl-link" disabled={levels.every(n=>!n)} onClick={()=>setConfirm(true)}><Icon name="refresh" size={16}/> 重新开始</button>}
  </Dialog>;
}
export function Intro({title,children,eyebrow='RL INFRA'}){
  return <header className="arl-intro"><div className="arl-wrap">
    <div className="arl-kicker">{eyebrow}</div>
    <h1 className="arl-brush">{title}</h1>
    <div className="arl-intro-text">{children}</div>
  </div></header>;
}
