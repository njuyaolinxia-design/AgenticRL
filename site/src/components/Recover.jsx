import React,{useState} from 'react';
import Link from '@docusaurus/Link';
import {useCoaching} from '../academy/coach/useCoaching';
import {systemsGuide} from '../academy/coach/systems';

function Page({done,identified}){
  return <svg viewBox="0 0 86 94" className="sheet-icon" fill="none" aria-hidden="true">
    <g strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 11H53L69 27V83H13Z" stroke="currentColor" opacity=".2" fill="currentColor" transform="translate(4 4)"/>
      <path d="M13 11H53L69 27V83H13Z" stroke="currentColor" fill="var(--sheet)" />
      <path d="M53 11V27H69" stroke="currentColor" fill="var(--paper-fold)"/>
      <path d="M24 30H39 M24 41H56 M24 51H48" stroke="currentColor" />
      {done?<path d="M24 62H44" stroke="currentColor"/>:<path d="M24 62h2m5 0h2m5 0h2" stroke="currentColor" />}
      <circle cx="65" cy="76" r="13.5" stroke="var(--sheet)" strokeWidth="3" fill={identified?'var(--cobalt)':'var(--soft-gray)'}/>
      {identified?<path d="m59 76 4 4 8-9" stroke="#fff" strokeWidth="2.6"/>:<path d="M60 76h.2m4.8 0h.2m4.8 0h.2" stroke="#fff" strokeWidth="3"/>}
    </g>
  </svg>
}

export default function Recover({compact=false}){
  const [done,setDone]=useState([true,false,true,false]);
  const [marks,setMarks]=useState(true);
  const total=done.filter(Boolean).length;
  const saved=marks?total:0;
  const n=4-saved;
  const title=compact?'重启后，还要重做几份？':'模拟一次程序重启';
  const {coach,mark}=useCoaching('s6',[!marks && total>0],{marks,total,saved,n},systemsGuide,!compact);
  return <section className={'recovery '+(compact?'mini':'lab')} aria-label={title}>
    <div className="labTop">
      <span className="labFlag"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><path d="M8 3h8m-7 0v7L3 19q-1 2 2 2h14q3 0 2-2l-6-9V3M6 15h12"/></svg>互动实验</span>
      <span className="commit">verl · c147f56</span>
    </div>
    <div className="labQuestion">{title}</div>
    {!compact&&coach}
    {!compact&&<p>这里的四份答卷从 0 开始编号。点答卷切换「已交」和「未交」，再关掉「保留交卷记录」。答卷还在，程序还能确认哪几份交过吗？</p>}
    <div className="sheets">
    {done.map((d,i)=>{
      const item=<><Page done={d} identified={marks&&d}/><span style={{textWrap:'balance'}}>{i} 号 · {d?'已交':'未交'}</span></>;
      return compact?<div key={i} className={d?"sheet done":"sheet"}>{item}</div>:
        <button type="button" key={i} className={d?"sheet done":"sheet"} aria-pressed={d} aria-label={i+' 号交卷'} onClick={()=>setDone(done.map((v,j)=>j===i?!v:v))}>{item}</button>
    })}
    </div>
    <div className="labBar">
      <button type="button" className="toggle" role="switch" aria-checked={marks} onClick={()=>setMarks(!marks)}><span className="knob" aria-hidden="true"/>保留交卷记录</button>
      <span role="status" className="retry">需重做 <b>{n}</b> 份</span>
    </div>
    {!compact&&<div className="verdict" aria-live="polite">
      <p>{!marks?'所有交卷记录都丢了，即使答卷上有字，程序也无法确认哪份已完成。': total===0?'还没有人交卷，程序需要重新发出全部四份。':'程序能确认 '+saved+' 份已交，只需要再发出 '+n+' 份。'}旧版本在整组仍标为进行中时，会重新发出全部 4 份。</p>
      <button type="button" className="reset" onClick={()=>{setDone([true,false,true,false]);setMarks(true)}}>恢复初始状态</button>
    </div>}
    {!compact&&mark}
    {compact&&<div className="labBottom"><span>试着切换开关，观察结果</span><Link to="/docs/labs/verl-reissue/">查看原理 →</Link></div>}
  </section>
}
