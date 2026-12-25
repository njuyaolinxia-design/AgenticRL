import React,{useEffect,useRef} from 'react';
import {Icon} from '../common';
import './Welcome.css';

const key='arl.intro.v2';
let acknowledged=false;

export function seenIntro(){
  if(acknowledged)return true;
  try{return !!window.localStorage.getItem(key);}
  catch{return false;}
}

// Opening the orientation never changes lesson scores or awards a seal.
export default function Welcome({onChoose}){
  const dialog=useRef(null),primary=useRef(null);
  useEffect(()=>{
    const el=dialog.current,previous=document.activeElement,overflow=document.body.style.overflow;
    if(el.showModal)el.showModal();
    else el.setAttribute('open','');
    document.body.style.overflow='hidden';
    primary.current.focus({preventScroll:true});
    return ()=>{
      el.close?.();
      document.body.style.overflow=overflow;
      if(previous?.isConnected)previous.focus({preventScroll:true});
    };
  },[]);
  function choose(start){
    acknowledged=true;
    try{window.localStorage.setItem(key,start?'start':'explore');}catch{/* tab only */}
    onChoose(start);
  }
  return <dialog className="atlas-welcome" ref={dialog} aria-labelledby="intro-title" aria-describedby="intro-desc"
    onCancel={e=>{e.preventDefault();choose(false);}} onClick={e=>{if(e.target===dialog.current)choose(false);}}>
    <div className="atlas-welcome-paper">
      <button type="button" className="intro-dismiss" onClick={()=>choose(false)} aria-label="关闭指南"><Icon name="close" size={20}/></button>
      <div className="arl-kicker">问道 AI Infra　·　新手指南</div>
      <h2 id="intro-title">从划一桨到搭建训练系统</h2>
      <p id="intro-desc">AI 怎么学会绕礁？训练中断了怎么办？跟着小船，从零搭建<span>强化学习训练系统</span><span>（RL Infra）</span>。</p>
      <ol>{['强化学习基础','采样与训练','显存、推理与并行','verl 实战与排障'].map((title,i)=>
        <li key={title}><i>0{i+1}</i>{title}</li>)}</ol>
      <p className="intro-steps">学概念 → 做实验 → 闯关 → 读代码</p>
      <button ref={primary} type="button" className="arl-btn" data-guide="begin" onClick={()=>choose(true)}>我是新手，从问津渡开始 <Icon name="arrow" size={18}/></button>
      <button type="button" className="intro-browse" data-guide="browse" onClick={()=>choose(false)}>先逛逛 3D 全景地图</button>
    </div>
  </dialog>;
}
