import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import {levels} from './catalog';
import {drill,judge} from './drills';
import {recordAttempt} from '../learning';
import {chapterById} from '../story/route';
import StudyResult from '../StudyResult';

export function launch(id,saved,offset=0){
  const [realm,n]=id.split('.');
  const old=saved.drills[id];
  const seed=old&&!old.last&&old.seed!==undefined&&!offset?old.seed:
    ((old?.seed??0)+Number(!!old)+offset)%1000000;
  return {realm,level:Number(n),seed};
}

export default function Practice({info,change,close,onFeedback}){
  const {realm,level,seed}=info;
  const lesson=chapterById(realm);
  const id=realm+'.'+level;
  const task=drill(realm,level,seed);
  const [value,write]=useState('');
  const [hint,reveal]=useState(false);
  const [result,set]=useState(null);
  const top=useRef(null),bottom=useRef(null);
  const sent=useRef(false);
  useEffect(()=>{
    top.current?.focus({preventScroll:true});
    top.current?.scrollIntoView({block:'start'});
  },[]);
  useEffect(()=>{if(result)bottom.current?.scrollIntoView({block:'nearest'});},[result]);
  function submit(event){
    event.preventDefault();
    if(sent.current)return;
    const grade=judge(task,value);
    set(grade);
    if(grade.invalid)return;
    sent.current=true;
    recordAttempt('drill',id,grade.ok,{seed,message:grade.message});
    onFeedback({realm,title:task.title,question:task.question,hint:task.hint,ok:grade.ok,text:grade.message});
  }
  function update(raw){
    if(result?.ok)return;
    sent.current=false;
    set(null);
    write(raw);
  }
  const passed=result?.ok;
  return <section className="yt-practice" data-exercise={id} data-seed={seed} aria-label="师父随堂练" ref={top} tabIndex={-1}>
    <header><b>随堂练 · {lesson.region.place}</b><button type="button" onClick={close}>回到对话 ↑</button></header>
    <div className="yt-switch" role="group" aria-label="练习难度">{levels.map((name,i)=>
      <button type="button" key={name} aria-pressed={i+1===level}
        onClick={()=>{if(i+1!==level)change(realm+'.'+(i+1));}}>{name}</button>)}</div>
    <form onSubmit={submit}>
      <h3>{task.title}</h3>
      <p id="yt-question">{task.question}</p>
      {task.choices?<div role="group" className="yt-options" aria-labelledby="yt-question">{task.choices.map((option,i)=>
        <button key={i} type="button" aria-pressed={value===i} disabled={passed} data-pick={i} onClick={()=>update(i)}>
          <b>{'ABC'[i]}</b>{option}</button>)}</div>:
      <label className="yt-number"><span>我的答案</span>
        <input name="calculation" inputMode="decimal" maxLength={10} autoComplete="off" disabled={passed}
          value={value} onChange={e=>update(e.target.value)}/>{task.unit}</label>}
      {hint&&<p className="yt-hint">师父提示　{task.hint}</p>}
      <div className="yt-controls">
        {!passed&&<button type="submit" className="arl-btn" disabled={value===''||result?.ok===false&&!result.invalid}>请师父批改</button>}
        {!passed&&<button type="button" onClick={()=>reveal(!hint)} aria-expanded={hint}>{hint?'收起提示':'给点提示'}</button>}
        <button type="button" onClick={()=>change(id,(seed+1)%1000000)}>换一道题</button>
      </div>
    </form>
    <div ref={bottom} role="status">{result&&<div className="yt-grade" data-ok={result.invalid?'invalid':result.ok}>
      <b>{result.invalid?'检查一下输入':result.ok?'答对了':'再想一步，修改后重新提交'}</b>
      <p>{result.message}</p>
      {!result.invalid&&<StudyResult item={'drills.'+id}/>}
      <div className="yt-controls">
        {passed&&level<3&&<button type="button" className="arl-btn" onClick={()=>change(realm+'.'+(level+1))}>试试下一阶</button>}
        {!passed&&!result.invalid&&<Link to={lesson.guide}>回实验验证</Link>}
        <Link to={lesson.chapter}>回{lesson.region.place}剧情 →</Link>
      </div>
    </div>}</div>
    <small>答对计入今日「知」。法宝需在本境赢得。</small>
  </section>;
}
