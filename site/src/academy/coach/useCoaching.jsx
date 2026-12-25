import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {chapterById,chapterPath} from '../story/route';
import Mentor from '../story/Mentor';
import LabMark from '../LabMark';
import {recordLab,recordAttempt} from '../learning';
import {useToday} from '../useToday';
import {useLearning} from '../useLearning';
import {labCatalog} from '../labCatalog';
import {newRound,observe,assist,paceOf,levels,realmOf,replayLink} from './model';
import './Coach.css';

function useReminder(panel,wait,setRound){
  useEffect(()=>{
    if(!wait||!panel.current||typeof IntersectionObserver==='undefined')return;
    let visible=false,timer;
    const reset=()=>{
      clearTimeout(timer);
      if(visible&&!document.hidden){
        timer=setTimeout(()=>setRound(r=>r.hint?r:assist(r,1,'idle')),wait*1000);
      }
    };
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;reset();});
    const scope=panel.current.parentElement;
    observer.observe(scope);
    document.addEventListener('visibilitychange',reset);
    scope.addEventListener('input',reset);
    scope.addEventListener('click',reset);
    return ()=>{
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener('visibilitychange',reset);
      scope.removeEventListener('input',reset);
      scope.removeEventListener('click',reset);
    };
  },[panel,wait,setRound]);
}

function locate(element){
  if(!element)return;
  element.scrollIntoView({block:'center',inline:'nearest'});
  const focusable='button:enabled,input:enabled,a[href],[tabindex]';
  const control=element.matches(focusable)?element:element.querySelector(focusable);
  control?.focus({preventScroll:true});
}

function Recap({id,step,solo,record,summary}){
  const [choice,pick]=useState(null);
  const {check}=step;
  const correct=choice===check.correct;
  const realm=realmOf(id);
  function answer(i){
    if(choice!==null)return;
    pick(i);
    const ok=i===check.correct;
    recordAttempt('recap',id,ok,{message:ok?check.why:check.prompt+' 你选了「'+check.choices[i]+'」。'+check.why});
  }
  return <section className="lc-box lc-recap" aria-label="实验复盘">
    <div className="lc-row"><strong>换个场景试试</strong>
      <small>{summary?levels[summary.hint]:record?'再次复习':'带练复盘'} · 1 题</small></div>
    <div className="lc-question">{check.prompt}</div>
    <div className="lc-answers">
      {check.choices.map((label,i)=><button type="button" key={i} disabled={choice!==null}
        data-pick={i} data-result={i===choice?correct?'hit':'miss':undefined}
        onClick={()=>answer(i)}>{label}</button>)}
    </div>
    <div aria-live="polite">{choice!==null&&<>
      <div className="lc-note"><b>{correct?'答对了。':'再想一想。'}</b>{check.why}</div>
      <div className="lc-links">
        {!correct&&<button type="button" className="lc-retry" onClick={()=>pick(null)}>再答一次</button>}
        {!id.startsWith('j')&&<>
          {correct&&<Link to={chapterPath(realm)}>回到{chapterById(realm).region.place} →</Link>}
          <Link to="/progress/#coach">看手记 →</Link>
          <a href={solo}>独立再练</a>
        </>}
      </div>
    </>}</div>
    {choice===null&&<small>答对计入今日「知」。答错可订正，已完成的实验会保留。</small>}
  </section>;
}

// All simulators pass only their own controls and calculated results. One
// observer supplies both the optional guide and the original lab receipt.
export function useCoaching(id,checks,state,guide,enabled=true){
  const saved=useLearning();
  const day=useToday();
  const {search}=useLocation();
  const browser=useIsBrowser();
  const params=new URLSearchParams(browser?search:'');
  const story=chapterById(params.get('mentor'))?.lab===id;
  const requested=params.get('coach');
  const solo=useBaseUrl(replayLink(id,'solo',search));
  const replay=useBaseUrl(replayLink(id,'1',search));
  const [preference,setPreference]=useState(null);
  const mode=preference?.search===search?preference.mode:
    requested==='review'&&saved.labs[id]?'review':requested==='solo'?'solo':
      story||requested==='1'||requested==='review'?'guide':'off';
  const change=mode=>setPreference({mode,search});
  const [round,setRound]=useState(()=>newRound(id));
  const {pending,hint,reason}=round;
  const practiced=saved.clock.days.some(d=>d.day===day&&d.items.includes('labs.'+id));
  const reviewing=mode==='review'&&!!saved.labs[id];
  const active=enabled&&mode==='guide'&&!reviewing;
  const finished=!pending.length;
  const step=enabled?guide(id,state,pending):null;
  const trace=enabled?JSON.stringify(state):'';
  const snapshot={id,day,trace,checks,practiced,enabled,done:!!saved.labs[id]};
  const prior=useRef(snapshot);
  const panel=useRef(null),result=useRef(null);
  const pace=paceOf(saved,id);
  useEffect(()=>{
    const before=prior.current;
    prior.current=snapshot;
    if(!enabled)return;
    if(!before.enabled||before.id!==id||before.day!==day||
        (before.practiced&&!practiced)||(before.done&&!snapshot.done)){
      setRound(newRound(id));
      setPreference(p=>p?.mode==='review'?null:p);
      return;
    }
    if(finished||(before.trace===trace&&checks.every((flag,i)=>flag===before.checks[i])))return;
    const next=observe(round,before.checks,checks,state,guide,id,active);
    setRound(next);
    if(!next.pending.length)recordLab(id,next.peak);
  });
  useReminder(panel,active&&!finished&&!hint&&!reason?pace.wait:0,setRound);
  const target=active&&!finished&&hint===2?step.target:null;
  useEffect(()=>{
    if(!target)return;
    const el=panel.current?.parentElement.querySelector(target);
    if(!el)return;
    el.setAttribute('data-coach-aim','true');
    return ()=>el.removeAttribute('data-coach-aim');
  },[target,trace]);
  if(!enabled)return {coach:null,mark:null};

  const lab=labCatalog.find(l=>l.id===id);
  const progress=lab.steps.length-pending.length;
  const ask=n=>setRound(r=>assist(r,n,n?'asked':'quiet'));
  const recap=<Recap key={id+day} {...{id,step,solo}} record={saved.recaps[id]} summary={saved.coaching[id]}/>;
  const show=mode!=='off'&&finished&&!reviewing;
  const coach=<aside className="lc-box lc-mentor" ref={panel} data-coach={id} data-mode={mode}
      data-help={active?hint:0} aria-label="师父带练">
    <div className="lc-row">
      <span className="lc-face" aria-hidden="true"><Mentor mood={step.wrong?'think':'talk'}/></span>
      <div className="lc-name">
        <strong>{reviewing?'实验复盘':show?'已完成操作':active?'砚舟带练':mode==='solo'?'自己练习':'师父带练'}</strong>
        <small>{reviewing?lab.title:show?'试试下方的复盘题':active?
          '已做 '+progress+' / '+lab.steps.length+' 步':mode==='solo'?'暂停主动提示':'卡住时给你线索'}</small>
      </div>
      {reviewing?<button type="button" onClick={()=>change('guide')}>回到实验</button>:
      show?<button type="button" onClick={()=>locate(result.current)}>去复盘</button>:
      active?<button type="button" className="lc-pause" onClick={()=>change('solo')}>自己试</button>:
        <button type="button" className="lc-start" onClick={()=>change('guide')}>
          {finished?'看复盘':mode==='solo'?'请师父':'开始带练'}</button>}
    </div>
    {reviewing?recap:show?<div aria-live="polite" className="lc-observe">{step.lesson} <a href={replay}>重新跟练 →</a></div>:
      active&&<>
        <div aria-live="polite" aria-atomic="true">
          <div className="lc-observe">{!round.started&&pace.lead}{step.seen}</div>
          <div className="lc-question">{step.ask}</div>
          {hint>0&&<div className="lc-note"><b>{hint===2?'动手试试':reason==='idle'?'需要一点线索吗？':reason==='wrong'?'一起找原因':'想一想'}</b>
            {hint===1?step.clue:step.action}</div>}
        </div>
        <div className="lc-links">
          {hint<2?<button type="button" className="lc-hint" onClick={()=>ask(hint+1)}>{hint?'指出位置':'给点提示'}</button>:
            <button type="button" className="lc-find" onClick={()=>locate(panel.current.parentElement.querySelector(target))}>去操作</button>}
          {hint>0&&<button type="button" onClick={()=>ask(0)}>收起提示</button>}
          {!id.startsWith('j')&&<Link to="/coach/">换实验 →</Link>}
        </div>
      </>}
  </aside>;
  const mark=<>
    {show&&<div ref={result} className="lc-result">{recap}</div>}
    {active&&!finished&&<button type="button" className="lc-back" onClick={()=>locate(panel.current)}>
      {hint?'师父有提示':'回看师父的问题'} ↑</button>}
    <LabMark id={id} pending={pending}/>
  </>;
  return {coach,mark};
}
