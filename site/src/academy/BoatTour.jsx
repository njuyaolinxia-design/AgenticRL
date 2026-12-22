import React,{useEffect,useState,useRef} from 'react';
import Link from '@docusaurus/Link';
import {Icon,Dialog,resumeCourse,numerals} from './common';
import {lessons} from './lessons';
import {hourName,riverTime} from './riverPath';
import './BoatTour.css';

export default function Voyage({onClose,onFailure,initial,levels,preview=false,light='auto'}){
  const [id,select]=useState(initial);
  const [route,follow]=useState(preview);
  const [painted,paint]=useState(false);
  // Follow neighbouring stops in both directions instead of racing back
  // across the whole river when the boat reaches the end.
  const [direction,cruise]=useState(0);
  const next=id===lessons.length?id-1:id===1?id+1:id+direction;
  const stop=()=>cruise(0);
  const mount=useRef();
  const view=useRef();
  const latest=useRef(id);
  const along=useRef(route);
  const grades=useRef(levels);
  useEffect(()=>{grades.current=levels;view.current?.updateLights(levels);},[levels]);
  useEffect(()=>{
    let disposed=false,frame;
    const el=mount.current;
    const leave=()=>{if(!disposed)onFailure();};
    el.addEventListener('webglcontextlost',leave,true);
    import('./voyage.js').then(({createVoyage})=>{
      if(disposed)return;
      view.current=createVoyage(el,latest.current,window.matchMedia('(prefers-reduced-motion: reduce)').matches,{levels:grades.current,light,preview:along.current});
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
      if(e.key==='Tab')stop();
      if(Object.hasOwn(actions,e.key)){e.preventDefault();stop();actions[e.key]();}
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
  },[light]);
  useEffect(()=>{latest.current=id;view.current?.goTo(id);},[id]);
  useEffect(()=>{along.current=route;view.current?.setLight(light,route);},[light,route]);
  useEffect(()=>{
    if(!direction || !painted)return;
    let timer,started,remaining=8000;
    function schedule(){
      if(document.hidden){
        if(timer!==undefined){
          clearTimeout(timer);
          timer=undefined;
          remaining=Math.max(0,remaining-(performance.now()-started));
        }
      }else if(timer===undefined){
        started=performance.now();
        timer=setTimeout(()=>{
          if(document.hidden)return;
          cruise(next-id);
          select(next);
        },remaining);
      }
    }
    schedule();
    document.addEventListener('visibilitychange',schedule);
    return ()=>{
      clearTimeout(timer);
      document.removeEventListener('visibilitychange',schedule);
    };
  },[direction,id,next,painted]);
  const l=lessons[id-1];
  return <Dialog title="自由漫游" wide onClose={onClose}>
    <div className="sail-window">
      <div ref={mount} className={'sail-mount'+(painted?' painted':'')} aria-hidden="true"
        onPointerDown={stop} onWheel={stop}/>
      <div className="sail-label" aria-live="polite" aria-atomic="true">
        <span>第{numerals[id]}关</span><b className="arl-brush">{l.scene}</b>
        <small>{light!=='auto'?'固定':route?'沿途':'随进度'} · {hourName(riverTime(light,levels,route?id-1:null))}</small>
      </div>
      <div className="sail-guide">
        <button type="button" className="sail-cruise" disabled={!painted}
          title={direction?'停在当前站':'每 8 秒自动前往相邻一站'}
          onClick={()=>{if(!direction){follow(true);view.current?.resetView();}cruise(direction?0:1);}}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
            <path d={direction?'M3 2h3.5v12H3zm6.5 0H13v12H9.5z':'M3 1.5 14 8 3 14.5z'}/>
          </svg>
          {direction?'暂停巡游':'沿江巡游'}
        </button>
        <small className="sail-tip">{direction?'下一站 · '+lessons[next-1].scene+'　拖动即停':'拖动环顾 · 滚轮或双指缩放'}</small>
      </div>
      <div className="sail-controls" onClick={stop}>
        <button type="button" className="sail-portrait" aria-label="船夫特写" title="船夫特写" disabled={!painted} onClick={()=>view.current?.focusBoat()}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 10 12 3l10 7ZM8 10a4 5 0 0 0 8 0M4 21c2-8 14-8 16 0M12 3v-1"/>
          </svg><span>船夫特写</span>
        </button>
        <button type="button" aria-label="放大" onClick={()=>view.current?.zoomBy(1.25)}>+</button>
        <button type="button" aria-label="缩小" onClick={()=>view.current?.zoomBy(.8)}>−</button>
        <button type="button" aria-label="复原视角" onClick={()=>view.current?.resetView()}><Icon name="refresh"/></button>
      </div>
    </div>
    <div className="sail-meta">
      <div className="sail-select">{lessons.map(s=><button key={s.id} type="button" className={levels[s.id-1]===2?'lit-stop':''} aria-label={'前往'+s.scene+(levels[s.id-1]===2?'，已点亮':'')} aria-pressed={s.id===id} onClick={()=>{stop();follow(true);select(s.id);}}>{numerals[s.id]}</button>)}</div>
      <span>{l.title}</span><Link key={id} className="arl-btn" to={resumeCourse(id,levels)}>{['进入本关','继续答题','重温本关'][levels[id-1]]}<Icon name="arrow" size={18}/></Link>
    </div>
  </Dialog>;
}
