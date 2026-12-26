import React from 'react';
import {Icon} from '../common';
import StudyResult from '../StudyResult';
import './LabTask.css';

export function Pick({label,options,value,change}){
  return <div className="vo-pick" role="group" aria-label={label}>
    <b>{label}</b>
    <div>{options.map(([id,text])=>
      <button type="button" key={id} aria-pressed={value===id} onClick={()=>change(id)}>{text}</button>)}</div>
  </div>;
}
export function NumberBox({label,value,change}){
  return <label className="vo-number">{label}
    <input type="number" inputMode="numeric" min="0" step="1" value={value} onChange={e=>change(e.target.value)}/>
  </label>;
}
function Steps({stages,passed}){
  const current=stages.findIndex(([,done])=>!done);
  return <ol className="lab-steps" aria-label="实验操作进度">
    {stages.map(([label,filled],index)=>{
      const done=passed||!!filled;
      return <li key={label} data-done={done} aria-current={!passed&&current===index?'step':undefined}>
        <span>{done?<><Icon name="check" size={15}/><span className="sr-only">已操作</span></>:index+1}</span>
        {label}
      </li>;
    })}
  </ol>;
}

function Locked(){
  return <button type="button" disabled className="rr-next lab-locked" aria-label="下一步 · 闯关，实验通过后开启">
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" width="16" height="16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <rect x="4.5" y="10" width="15" height="11" rx="2"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14v3"/>
    </svg>
    下一步 · 闯关
  </button>;
}

export default function LabTask({id,goal,stages,children,hint,action,ready,judge,form,feedback,result,restart,continueTo}){
  const passed=result?.ok;
  const hintId='lab-hint-'+id;
  return <section className="vo-lab lab-task" data-lab={id} aria-label="随船实验">
    <header className="lab-heading">
      <h3>动手试一试</h3>
      <div className="lab-goal" id={'goal-'+id}>{goal}</div>
    </header>
    <Steps stages={stages} passed={passed}/>
    <fieldset ref={form} tabIndex={-1} aria-labelledby={'goal-'+id} disabled={!!result}>
      {children}
    </fieldset>
    {result&&<div className={'vo-feedback'+(passed?'':' vo-retry')} role="status" ref={feedback} tabIndex={-1}>
      <b>{passed?'实验通过，可以闯关了！':id==='ferry'?'试试换个方向':'再检查一下'}</b>
      <p>{result.message}</p>
      <StudyResult item={'voyages.'+id}/>
    </div>}
    <div className="lab-dock" role="group" aria-label="实验操作与下一步">
      {!result&&<div className="lab-hint" id={hintId} aria-live="polite">{hint}</div>}
      <div className="lab-buttons">
        {!result?<button type="button" className="arl-btn vo-check" disabled={!ready}
          aria-describedby={hintId} onClick={judge}>{action}</button>:
          passed?<button type="button" className="arl-link lab-replay" onClick={restart}>再练一次</button>:
          <button type="button" className="arl-btn lab-retry" onClick={restart}>{id==='ferry'?'重新掌舵':'修改答案'}</button>}
        {passed?continueTo:<Locked/>}
      </div>
    </div>
  </section>;
}
