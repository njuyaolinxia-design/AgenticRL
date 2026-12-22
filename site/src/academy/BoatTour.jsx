import React,{useEffect,useState,useRef} from 'react';
import Link from '@docusaurus/Link';
import {Icon,Dialog,Scene,course,numerals} from './common';
import {lessons} from './lessons';

export default function Voyage({onClose,initial}){
  const [id,select]=useState(initial);
  const [status,setStatus]=useState('loading');
  const mount=useRef();
  const view=useRef();
  const latest=useRef(id);
  useEffect(()=>{
    let disposed=false;
    const el=mount.current;
    const restore=()=>{if(!disposed)setStatus('static');};
    el.addEventListener('webglcontextlost',restore,true);
    import('./voyage.js').then(({createVoyage})=>{
      if(disposed)return;
      view.current=createVoyage(el,latest.current,window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      setStatus('ready');
    }).catch(restore);
    return ()=>{
      disposed=true;
      el.removeEventListener('webglcontextlost',restore,true);
      view.current?.dispose();
      view.current=null;
    };
  },[]);
  useEffect(()=>{latest.current=id;view.current?.goTo(id);},[id]);
  const l=lessons[id-1];
  return <Dialog title="山河游览" wide onClose={onClose}>
    <div className="sail-window">
      <div ref={mount} className="sail-mount" aria-hidden="true"/>
      {status!=='ready'&&<div className="sail-static"><Scene id={id}/><span role="status">{status==='loading'?'正在铺开山水长卷…':'当前使用静景模式，可照常选关。'}</span></div>}
      <div className="sail-label" aria-live="polite"><span>第{numerals[id]}关</span><b className="arl-brush">{l.scene}</b></div>
      {status==='ready'&&<small className="sail-tip">拖动环顾 · 选关行舟</small>}
    </div>
    <div className="sail-meta">
      <div className="sail-select">{lessons.map(s=><button key={s.id} aria-label={'前往'+s.scene} aria-pressed={s.id===id} onClick={()=>select(s.id)}>{numerals[s.id]}</button>)}</div>
      <span>{l.title}</span><Link className="arl-btn" to={course(id)}>进入本关<Icon name="arrow" size={18}/></Link>
    </div>
  </Dialog>;
}
