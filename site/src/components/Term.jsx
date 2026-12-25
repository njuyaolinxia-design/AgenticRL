import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {glossary} from '../academy/glossary';
import {useLearning} from '../academy/useLearning';
import './Term.css';

// This child is mounted only after an interaction in the browser. Fixed
// coordinates and a portal keep a definition outside scrollable lesson cards.
function Definition({term,anchor,panel,uid,cancel,leave}){
  const score=useLearning().terms[term.id];
  useLayoutEffect(()=>{
    const button=anchor.current,tip=panel.current;
    const navbar=document.querySelector('.focus-top, .arl-nav');
    function position(){
      const box=button.getBoundingClientRect();
      const width=document.documentElement.clientWidth||window.innerWidth;
      const height=window.innerHeight;
      const top=Math.max(0,navbar?.getBoundingClientRect().bottom||0);
      tip.hidden=box.bottom<top||box.top>height||box.right<0||box.left>width;
      if(tip.hidden)return;
      const center=(box.left+box.right)/2;
      const x=Math.max(10,Math.min(width-10-tip.offsetWidth,center-tip.offsetWidth/2));
      const above=box.top-top-20,below=height-box.bottom-20;
      const onTop=above>=tip.offsetHeight||above>below;
      const y=onTop?box.top-tip.offsetHeight-10:box.bottom+10;
      tip.style.left=x+'px';
      tip.style.top=Math.max(10,Math.min(y,height-tip.offsetHeight-10))+'px';
    }
    position();
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(position):null;
    observer?.observe(button);
    observer?.observe(tip);
    window.addEventListener('resize',position);
    window.addEventListener('scroll',position,true);
    return ()=>{
      window.removeEventListener('resize',position);
      window.removeEventListener('scroll',position,true);
      observer?.disconnect();
    };
  },[anchor,panel]);
  return createPortal(
    <span ref={panel} role="tooltip" id={uid} className="arl-definition"
        onPointerEnter={cancel} onPointerLeave={leave}>
      <b>{term.label}</b> <span lang="en">{term.english}</span>
      <span>{term.definition}</span>
      <span>{term.example}</span>
      {score&&<small data-ok={score.last}>词典小测 · {score.last?'上次答对':'待复练'}</small>}
    </span>,document.body);
}

export default function Term({id,children}){
  const term=glossary[id];
  const uid=useId();
  const anchor=useRef(null),panel=useRef(null),timer=useRef();
  const [mode,setMode]=useState('');
  const open=!!mode;
  const cancel=()=>clearTimeout(timer.current);
  function preview(next){
    cancel();
    setMode(old=>old==='pinned'?'pinned':next);
  }
  function leave(){
    cancel();
    // Allow the pointer to cross the small gap between the term and its note.
    timer.current=setTimeout(()=>setMode(old=>old==='hover'?'':old),180);
  }
  useEffect(()=>{
    if(!open)return;
    const close=()=>setMode('');
    function outside(e){
      if(!anchor.current?.contains(e.target)&&!panel.current?.contains(e.target))close();
    }
    function escape(e){if(e.key==='Escape')close();}
    // A pinned explanation gives way when another term opens.
    document.dispatchEvent(new Event('arl-term-open'));
    document.addEventListener('arl-term-open',close);
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('keydown',escape);
    return ()=>{
      clearTimeout(timer.current);
      document.removeEventListener('arl-term-open',close);
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('keydown',escape);
    };
  },[open]);
  if(!term)return children??id;
  return <>
    <button type="button" className="arl-term" data-term={id} ref={anchor}
      aria-expanded={open} aria-describedby={open?uid:undefined}
      onPointerEnter={e=>{if(e.pointerType!=='touch')preview('hover');}}
      onPointerLeave={leave} onFocus={()=>preview('focus')} onBlur={()=>setMode('')}
      onClick={()=>setMode(old=>old==='pinned'?'':'pinned')}>
      {children??term.label}
    </button>
    {open&&<Definition {...{term,uid,anchor,panel,cancel,leave}}/>}
  </>;
}
