import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import Mentor from '../story/Mentor';
import {useLearning} from '../useLearning';
import {stages} from './route';
import './ProjectCoach.css';

export const ProjectMode=createContext({active:true,setActive:()=>{}});
function reveal(node){
  if(!node)return;
  const selector='button:enabled,input:enabled,select:enabled,summary,a[href],[tabindex]';
  const control=node.matches(selector)?node:node.querySelector(selector);
  node.scrollIntoView({block:'center',inline:'nearest'});
  control?.focus({preventScroll:true});
}

// A short jump link is available while the learner works below the prompt.
// Never move the viewport or focus unless they explicitly ask.
function useJump(panel,enabled){
  const [out,setOut]=useState(false);
  useEffect(()=>{
    if(!enabled||!panel.current||typeof IntersectionObserver==='undefined')return;
    const anchor=panel.current;
    const scope=anchor.closest('.vp-main');
    let past=false,inside=false;
    const observer=new IntersectionObserver(entries=>{
      for(const e of entries){
        if(e.target===anchor)past=!e.isIntersecting&&e.boundingClientRect?.bottom<=84;
        else inside=e.isIntersecting;
      }
      setOut(past&&inside);
    },{rootMargin:'-84px 0px -100px 0px'});
    observer.observe(anchor);
    observer.observe(scope);
    return ()=>observer.disconnect();
  },[enabled,panel]);
  return enabled&&out;
}

export function useProjectCoach(id,state,guide,onSubmit){
  const {active,setActive}=useContext(ProjectMode);
  const saved=useLearning();
  const step=stages.find(s=>s.id===id);
  const previous=saved.practicum[id];
  const row=guide(state);
  const panel=useRef(null);
  const round=useRef({peak:0,assisted:active,attempts:0});
  const [request,setRequest]=useState(null);
  const token=row.key+(row.wrong?':retry':'');
  const hint=active&&!row.passed?(request?.token===token?request.level:row.wrong?1:0):0;
  const locator=hint===2?row.target:null;
  const showJump=useJump(panel,active&&!row.passed);
  const [slow,setSlow]=useState(false);
  const canWait=active&&!row.passed&&!hint&&!request;
  const wait=previous?.issue?14000:previous?.solo?40000:24000;
  useEffect(()=>{
    if(active)round.current.assisted=true;
    round.current.peak=Math.max(round.current.peak,hint);
  },[active,hint]);
  useEffect(()=>{
    setRequest(old=>old?.token===token?old:null);
  },[token]);
  useEffect(()=>{
    setSlow(false);
    if(!canWait||!panel.current||typeof IntersectionObserver==='undefined')return;
    const root=panel.current.closest('.vp-main');
    let visible=false,timer;
    const reset=()=>{
      clearTimeout(timer);
      setSlow(false);
      if(visible&&!document.hidden)timer=setTimeout(()=>setSlow(true),wait);
    };
    const observer=new IntersectionObserver(([hit])=>{visible=hit.isIntersecting;reset();});
    observer.observe(root);
    root.addEventListener('click',reset);
    root.addEventListener('input',reset);
    document.addEventListener('visibilitychange',reset);
    return ()=>{
      clearTimeout(timer);
      observer.disconnect();
      root.removeEventListener('click',reset);
      root.removeEventListener('input',reset);
      document.removeEventListener('visibilitychange',reset);
    };
  },[canWait,token,wait]);
  useEffect(()=>{
    if(!locator)return;
    const target=panel.current.closest('.vp-main').querySelector(locator);
    if(!target)return;
    target.dataset.projectAim='true';
    return ()=>target.removeAttribute('data-project-aim');
  },[locator,token]);
  function submit(ok,issue){
    const r=round.current;
    onSubmit(ok,{hint:r.peak,solo:ok&&!r.assisted&&!r.attempts,issue});
    r.attempts++;
  }
  const ask=level=>setRequest({token,level});
  const initial=previous?.issue&&!round.current.attempts;
  const coach=<aside className="pc-mentor" aria-label="砚舟项目带练" ref={panel} data-mode={active?'guide':'solo'}
      data-help={hint} data-step={row.key} data-pass={!!row.passed}>
    <div className="pc-head">
      <span aria-hidden="true"><Mentor mood={row.wrong?'think':'talk'}/></span>
      <div><strong>{row.passed?'本轮证据已齐':active?'砚舟带你做项目':'自己练习'}</strong>
        <small>{row.passed?step.label:active?row.wrong?'一起查原因':slow?'卡住了？先看一点思路。':'第 '+step.number+' 步 · '+step.label:
          round.current.assisted?'已暂停带练':'先自己做，再交给师父验收'}</small></div>
      {!row.passed&&<button type="button" className="pc-toggle" onClick={()=>setActive(!active)}>{active?'自己试':'请师父'}</button>}
    </div>
    {row.passed?<div className="pc-lesson" aria-live="polite">{row.lesson}</div>:active&&<>
      {initial&&<div className="pc-prior">上次卡在这里　{previous.issue}</div>}
      <div className="pc-talk" aria-live="polite" aria-atomic="true">
        <div className="pc-seen">{row.seen}</div>
        <strong>{row.ask}</strong>
        {!!hint&&<div className="pc-clue"><b>{hint===1?'思路':'操作'}</b>{hint===1?row.clue:row.action}</div>}
      </div>
      <div className="pc-actions">
        {hint<2?<button className="pc-hint" type="button" onClick={()=>ask(hint+1)}>{hint?'指出位置':'给点思路'}</button>:
          <button className="pc-find" type="button" onClick={()=>reveal(panel.current.closest('.vp-main').querySelector(locator))}>去操作</button>}
        {hint>0&&<button type="button" onClick={()=>ask(0)}>收起</button>}
        <Link to={'/tutor/?'+(saved.project[id]?.last===false?'focus=project.'+id:'realm='+step.topic)} target="_blank" rel="noopener noreferrer"
          aria-label="新窗口问师父，保留本页操作">问师父 ↗</Link>
      </div>
      {showJump&&<button className="pc-jump" type="button" onClick={()=>reveal(panel.current)}>
        {row.wrong?'师父 · 看错因':slow||hint?'师父有提示':'回看带练'} ↑</button>}
    </>}
  </aside>;
  return {coach,submit};
}
