import React, {useEffect, useRef, useState} from 'react';
import painting from '../../../static/img/eight-realms.webp';
import {Icon, numerals} from '../common';
import {regions} from './regions.js';
import './mountains.css';

const paths = [
  'M190 840 Q275 940 365 890T500 880',
  'M500 880 C635 935 733 766 830 820',
  'M830 820 Q941 700 863 585T840 450',
  'M840 450 C714 511 735 361 604 483 Q554 546 495 530',
  'M495 530 Q407 434 303 508T185 550',
  'M185 550 C41 416 76 280 210 240',
  'M210 240 C347 168 385 350 540 254 Q592 233 630 205',
];
const hours=['晨岚','晚霞','月夜'];
const beacon=[[21,80],[56,75],[85,70],[90,31],[50,42],[17,42],[21,11],[64,9]];
const water=[[32,92],[43,57],[50,91],[60,38],[25,71]];

function Scroll({index, relics, hour}) {
  return <>
    <img src={painting} fetchPriority="high" width="1536" height="1024" alt="江南渡口沿水车、赤炉、云关、镜湖、竹林、雷塔通往雪峰"/>
    <div className="wd-weather" style={{opacity:Math.min(1,hour)}}/>
    <div className="wd-night" style={{opacity:Math.max(0,hour-1)}}/>
    <div className="wd-mist"/>
    <svg className="wd-road" aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      {paths.map((d,i)=><path key={d} d={d} className={relics.includes(regions[i].id)?'lit':''}/>)}
    </svg>
    <div className="wd-charms" aria-hidden="true">
      {water.map(([x,y],i)=><i key={x} style={{left:x+'%',top:y+'%',animationDelay:-i*.87+'s'}}/>)}
      {beacon.map(([x,y],i)=><b key={i} className={i===index?'current':relics.includes(regions[i].id)?'kindled':''}
        style={{left:x+'%',top:y+'%'}}/>)}
    </div>
  </>;
}

export default function MountainStage({region,progress,select,clock,setClock}){
  const {scores,relics,solved}=progress;
  const index=regions.indexOf(region);
  const stage=useRef(), canvas=useRef(), flight=useRef(), pins=useRef([]);
  const [mode,setMode]=useState('scroll');
  const [issue,setIssue]=useState(false);
  const [tour,cruise]=useState(false);
  const [ready,setReady]=useState(false);
  const active=mode!=='scroll', close=mode==='near';
  const autoHour=Math.min(2,solved/13);
  const hour=clock==='auto'?autoHour:Number(clock);
  const latest=useRef();
  latest.current={index,close,hour};
  const step=delta=>select(regions[(index+delta+8)%8].id);
  useEffect(()=>{
    if(!tour) return;
    const tick=setTimeout(()=>{
      const {top,bottom}=stage.current.getBoundingClientRect();
      if(!document.hidden && bottom>0 && top<window.innerHeight) step(1);
      else cruise(false);
    },7800);
    return ()=>clearTimeout(tick);
  },[tour,index]);
  useEffect(()=>{
    if(!active) return;
    let disposed=false;
    function fail(){
      if(disposed)return;
      setIssue(true);setMode('scroll');setReady(false);cruise(false);
    }
    const node=canvas.current;
    function project(i,x,y){
      const pin=pins.current[i];
      if(!pin)return;
      pin.style.setProperty('--fly-x',x+'%');
      pin.style.setProperty('--fly-y',y+'%');
    }
    if(!window.WebGL2RenderingContext||!node.getContext('webgl2',{antialias:true,powerPreference:'low-power'})) {
      fail();
      return;
    }
    import('./flight.js').then(module=>module.prepareFlight()).then(create=>{
      if(disposed)return;
      flight.current=create(node,project,fail,()=>{if(!disposed)setReady(true);});
      const {index,close,hour}=latest.current;
      flight.current.set(index,close,hour);
    }).catch(fail);
    return ()=>{
      disposed=true;
      flight.current?.dispose();
      flight.current=null;
    };
  },[active]);
  useEffect(()=>{flight.current?.set(index,close,hour);},[index,close,hour]);
  function changeMode(next){
    cruise(false);setIssue(false);setMode(next);
    if(next==='scroll')setReady(false);
  }
  function tilt(e){
    if(active||e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const box=stage.current.getBoundingClientRect();
    stage.current.style.setProperty('--turn',3*((e.clientX-box.left)/box.width-.5)+'deg');
    stage.current.style.setProperty('--lean',-3*((e.clientY-box.top)/box.height-.5)+'deg');
  }
  return <div ref={stage} className="wd-stage" data-mode={ready?mode:'scroll'} onPointerMove={tilt}
      onPointerLeave={()=>{
        stage.current.style.removeProperty('--turn');
        stage.current.style.removeProperty('--lean');
      }} role="group" aria-label="八境地图，点选任意地标查看挑战">
    <div className="wd-layer">
      {!ready&&<Scroll {...{index,relics,hour}}/>}
      {active&&<canvas ref={canvas} className="wd-fly" aria-hidden="true"/>}
      {!(close&&ready)&&regions.map((r,i)=><button key={r.id} type="button" className="wd-pin" data-realm={r.id}
        ref={el=>{pins.current[i]=el;}} style={{'--x':r.pos[0]+'%', '--y':r.pos[1]+'%'}}
        onClick={()=>{select(r.id);if(active)changeMode('near');}} aria-pressed={r===region}
        aria-label={r.place+'，'+r.skill+'，已破 '+scores[r.id]+' / '+r.moves.length+' 招'}>
        <i>{relics.includes(r.id)?<Icon name="check" size={15}/>:numerals[i+1]}</i>
        <strong>{r.place}</strong><small>{r.skill}</small>
      </button>)}
    </div>
    <div className="wd-weatherbar">
      <button type="button" className="wd-3d" onClick={()=>changeMode(active?'scroll':'near')} aria-pressed={active}>
        <Icon name={active?'map':'cube'} size={17}/>{active?'水墨图':'3D 巡境'}
      </button>
      {ready&&<button type="button" className="wd-aerial" onClick={()=>changeMode(close?'far':'near')}>
        {close?'俯瞰八境':'飞临'+region.place}
      </button>}
      <label><Icon name={hour>1.5?'moon':'sun'} size={16}/>
        <select aria-label="八境时辰" value={clock} onChange={e=>setClock(e.target.value)}>
          <option value="auto">随修炼 · {hours[Math.round(autoHour)]}</option>
          {hours.map((name,i)=><option key={i} value={i}>{name}</option>)}
        </select>
      </label>
    </div>
    {active&&!ready&&<span className="wd-mountain-message" role="status">正在准备三维山河，可继续选境</span>}
    {issue&&<button className="wd-mountain-message" type="button" onClick={()=>setIssue(false)}>
      3D 暂不可用，仍可点图选境　×</button>}
    {ready&&close&&<div className="wd-flybar">
      <button type="button" aria-label="上一境" onClick={()=>{cruise(false);step(-1);}}><Icon name="back" size={16}/></button>
      <b aria-live="polite">{region.place}</b>
      <button type="button" aria-label="下一境" onClick={()=>{cruise(false);step(1);}}><Icon name="arrow" size={16}/></button>
      <button type="button" aria-pressed={tour} onClick={()=>cruise(!tour)}>{tour?'暂停巡游':'自动巡游'}</button>
    </div>}
  </div>;
}
