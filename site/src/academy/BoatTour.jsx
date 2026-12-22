import React,{useEffect,useState,useRef} from 'react';
import Link from '@docusaurus/Link';
import {Icon,Dialog,resumeCourse,numerals} from './common';
import {lessons} from './lessons';
import './BoatTour.css';

export default function Voyage({onClose,onFailure,initial,levels}){
  const [id,select]=useState(initial);
  const [painted,paint]=useState(false);
  const mount=useRef();
  const view=useRef();
  const latest=useRef(id);
  const grades=useRef(levels);
  useEffect(()=>{grades.current=levels;view.current?.updateLights(levels);},[levels]);
  useEffect(()=>{
    let disposed=false,frame;
    const el=mount.current;
    const leave=()=>{if(!disposed)onFailure();};
    el.addEventListener('webglcontextlost',leave,true);
    import('./voyage.js').then(({createVoyage})=>{
      if(disposed)return;
      view.current=createVoyage(el,latest.current,window.matchMedia('(prefers-reduced-motion: reduce)').matches,{levels:grades.current});
      frame=requestAnimationFrame(()=>{if(!disposed)paint(true);});
    }).catch(leave);
    function key(e){
      if(e.altKey||e.ctrlKey||e.metaKey||!view.current)return;
      const actions={
        ArrowLeft:()=>view.current.lookBy(-.24,0),ArrowRight:()=>view.current.lookBy(.24,0),
        ArrowUp:()=>view.current.lookBy(0,-.11),ArrowDown:()=>view.current.lookBy(0,.11),
        '+':()=>view.current.zoomBy(1.18),'=':()=>view.current.zoomBy(1.18),
        '-':()=>view.current.zoomBy(1/1.18),'0':()=>view.current.resetView()
      };
      if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();}
    }
    document.addEventListener('keydown',key);
    return ()=>{
      disposed=true;
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown',key);
      el.removeEventListener('webglcontextlost',leave,true);
      view.current?.dispose();
      view.current=null;
    };
  },[]);
  useEffect(()=>{latest.current=id;view.current?.goTo(id);},[id]);
  const l=lessons[id-1];
  return <Dialog title="自由漫游" wide onClose={onClose}>
    <div className="sail-window">
      <div ref={mount} className={'sail-mount'+(painted?' painted':'')} aria-hidden="true"/>
      <div className="sail-label" aria-live="polite"><span>第{numerals[id]}关</span><b className="arl-brush">{l.scene}</b></div>
      <small className="sail-tip">拖动环顾 · 滚轮或双指缩放</small>
      <div className="sail-controls">
        <button type="button" aria-label="放大" onClick={()=>view.current?.zoomBy(1.25)}>+</button>
        <button type="button" aria-label="缩小" onClick={()=>view.current?.zoomBy(.8)}>−</button>
        <button type="button" aria-label="复原视角" onClick={()=>view.current?.resetView()}><Icon name="refresh"/></button>
      </div>
    </div>
    <div className="sail-meta">
      <div className="sail-select">{lessons.map(s=><button key={s.id} className={levels[s.id-1]===2?'lit-stop':''} aria-label={'前往'+s.scene+(levels[s.id-1]===2?'，已点亮':'')} aria-pressed={s.id===id} onClick={()=>select(s.id)}>{numerals[s.id]}</button>)}</div>
      <span>{l.title}</span><Link key={id} className="arl-btn" to={resumeCourse(id,levels)}>{['进入本关','继续答题','重温本关'][levels[id-1]]}<Icon name="arrow" size={18}/></Link>
    </div>
  </Dialog>;
}
