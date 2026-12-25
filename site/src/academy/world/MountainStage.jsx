import React, {useEffect, useRef, useState} from 'react';
import painting from '../../../static/img/eight-realms.webp';
import {Icon, numerals} from '../common';
import {regions} from './regions.js';
import {landings} from './navigation.js';
import './mountains.css';
import './overview.css';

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

function Stick({flight}){
  const center=useRef(null);
  function steer(e){
    const start=center.current;
    if(e.pointerId!==start?.id)return;
    const x=e.clientX-start.x,z=e.clientY-start.y;
    const d=Math.hypot(x,z);
    const scale=d<4?0:1/Math.max(d,start.r);
    const panel=e.currentTarget.closest('.wd-stage');
    panel.style.setProperty('--stick-x',x*scale*start.r+'px');
    panel.style.setProperty('--stick-y',z*scale*start.r+'px');
    flight.current?.stick(x*scale,z*scale);
  }
  function release(e){
    if(center.current?.id!==e.pointerId)return;
    center.current=null;
    const panel=e.currentTarget.closest('.wd-stage');
    panel.style.removeProperty('--stick-x');
    panel.style.removeProperty('--stick-y');
    flight.current?.stick(0,0);
  }
  return <div className="wd-stick" aria-hidden="true"
    onPointerDown={e=>{
      if(center.current||e.button!==0)return;
      const box=e.currentTarget.getBoundingClientRect();
      center.current={x:box.left+box.width/2,y:box.top+box.height/2,r:box.width*.32,id:e.pointerId};
      e.currentTarget.setPointerCapture(e.pointerId);
      steer(e);
    }}
    onPointerMove={steer} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
    <span/><i/>
  </div>;
}

function Compass({relics,index,open}){
  return <button type="button" className="wd-aerial wd-radar" onClick={open} aria-label="俯瞰八境，选择目的地">
    <span className="wd-chart" aria-hidden="true">
      {landings.map(({x,z},i)=><i key={i} className={i===index?'here':relics.includes(regions[i].id)?'won':''}
        style={{left:(x+33)*100/66+'%',top:(z+30)*100/64+'%'}}/>)}
      <b className="wd-compass"/>
    </span><strong>俯瞰八境</strong>
  </button>;
}

function Riding({region,flight,encounter,progress}){
  const seek=()=>flight.current?.seek();
  return <>
    <div className="wd-target" hidden aria-hidden="true">
      <span>{region.spirit}</span><b className="wd-distance"/>
      <i>{region.moves.map((m,i)=><em key={m} data-beaten={i<progress.scores[region.id]}/>)}</i>
    </div>
    <Stick flight={flight}/>
    <button type="button" className="wd-seek" onClick={seek} aria-label={'自动靠近'+region.spirit+'，再次点按停止'}>
      <svg aria-hidden="true" viewBox="0 0 36 36" fill="currentColor">
        <path d="M30 2l-3 9-13 13-2-2 12-13-13 12-1-1 12-13zM6 17l12 12-5-1-3-3-5 6-2-2 6-5-3-3zM9 4l1.5 4L15 9l-4.5 1.5L9 15l-1.5-4.5L3 9l4.5-1z"/>
      </svg>
      <span className="wd-seek-go">寻兽</span><span className="wd-seek-stop">停下</span><span className="wd-seek-again">迎战</span>
    </button>
    <div className="wd-tips" aria-hidden="true">
      <span className="wd-desktop">WASD 移动 · 拖动转向</span><span className="wd-touch">摇杆移动 · 横划转向</span>
      <strong>靠近灵兽自动迎战</strong>
    </div>
    {encounter!=null&&<div className="wd-encounter" role="status">
      <small>{regions[encounter].place} · 灵兽现身</small><b>{regions[encounter].spirit}</b>
    </div>}
  </>;
}

export default function MountainStage({region,progress,select,start,clock,setClock,travel,home=false}){
  const {scores,relics,solved}=progress;
  const {view:mode=home?'far':'roam',setView:setMode,position,paused}=travel;
  const index=regions.indexOf(region);
  const stage=useRef(), canvas=useRef(), flight=useRef(), pins=useRef([]);
  const [issue,setIssue]=useState(false);
  const explicit=useRef(false);
  const [tour,cruise]=useState(false);
  const [ready,setReady]=useState(false);
  const [encounter,meet]=useState(null);
  const active=mode!=='scroll'&&!travel.defer,roam=mode==='roam',close=mode==='near';
  const autoHour=Math.min(2,solved/13);
  const hour=clock==='auto'?autoHour:Number(clock);
  const latest=useRef();
  const earned=regions.map(r=>relics.includes(r.id));
  const sealMask=earned.join();
  latest.current={index,mode,hour,select,start,earned,paused};
  const step=delta=>select(regions[(index+delta+8)%8].id);
  useEffect(()=>{
    if(!tour||paused||!close)return;
    const tick=setTimeout(()=>{
      const {top,bottom}=stage.current.getBoundingClientRect();
      if(!document.hidden && bottom>0 && top<window.innerHeight) step(1);
      else cruise(false);
    },7800);
    return ()=>clearTimeout(tick);
  },[tour,index,paused,close]);
  useEffect(()=>{
    if(encounter==null)return;
    if(!roam||encounter!==index){meet(null);return;}
    if(paused)return;
    const id=setTimeout(()=>latest.current.start(regions[encounter].id),
      matchMedia('(prefers-reduced-motion: reduce)').matches?75:670);
    return ()=>clearTimeout(id);
  },[encounter,paused,index,roam]);
  useEffect(()=>{
    if(!active)return;
    let disposed=false;
    function fail(){
      if(disposed)return;
      setIssue(explicit.current||node.dataset.ready==='true');setMode('scroll');setReady(false);cruise(false);
    }
    const node=canvas.current;
    function project(i,x,y){
      const pin=pins.current[i];
      if(!pin)return;
      pin.style.setProperty('--fly-x',x+'%');
      pin.style.setProperty('--fly-y',y+'%');
    }
    const events={home,save:position,select:i=>latest.current.select(regions[i].id),meet};
    async function load(){
      try {
        const auto=home&&!explicit.current;
        if(!window.WebGL2RenderingContext||auto&&navigator.connection?.saveData||
          !node.getContext('webgl2',{antialias:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:auto})){
          fail();return;
        }
        const module=await import('./flight.js');
        if(disposed)return;
        const create=await module.prepareFlight();
        if(disposed)return;
        flight.current=create(node,project,fail,()=>{if(!disposed)setReady(true);},events);
        const {index,mode,hour,earned,paused}=latest.current;
        flight.current.set(index,mode,hour,earned,paused);
      }catch{fail();}
    }
    // A deep link can open a lesson with the stage hidden. Defer scene
    // setup until the learner visits the map, with the poster already usable.
    let observer;
    if(home&&window.IntersectionObserver){
      observer=new IntersectionObserver(([entry])=>{
        if(!entry.isIntersecting||disposed)return;
        observer.disconnect();
        load();
      });
      observer.observe(node);
    }else load();
    return ()=>{
      disposed=true;
      observer?.disconnect();
      flight.current?.dispose();
      flight.current=null;
    };
  },[active,home]);
  useEffect(()=>{
    flight.current?.set(index,mode,hour,earned,paused);
  },[index,mode,hour,sealMask,paused,ready]);
  function changeMode(next){
    explicit.current=next!=='scroll';
    cruise(false);setIssue(false);setMode(next);
    if(next==='scroll')setReady(false);
  }
  function openRegion(id){
    // Passive changes (tour and flying) only change the current destination.
    // Only an explicit click enters the lesson.
    if(home){
      if(ready)changeMode('near');
      select(id,'enter');
      return;
    }
    select(id);
    if(active)changeMode('roam');
  }
  function tilt(e){
    if(active||e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const box=stage.current.getBoundingClientRect();
    stage.current.style.setProperty('--turn',3*((e.clientX-box.left)/box.width-.5)+'deg');
    stage.current.style.setProperty('--lean',-3*((e.clientY-box.top)/box.height-.5)+'deg');
  }
  return <div ref={stage} className={home?'wd-stage wd-overview':'wd-stage'} data-view={mode} data-mode={ready?mode:'scroll'} onPointerMove={tilt}
      onPointerLeave={()=>{
        stage.current.style.removeProperty('--turn');
        stage.current.style.removeProperty('--lean');
      }} role="group" aria-label="八境地图">
    <div className="wd-layer">
      {(home||!ready)&&<Scroll {...{index,relics,hour}}/>}
      {active&&<canvas ref={canvas} className="wd-fly" tabIndex={ready&&roam?0:-1}
        aria-label={roam?'御剑巡境。用 WASD 或方向键移动，拖动转向，点击地面飞行。靠近灵兽自动迎战。':close?region.place+'近景，横向拖动转动视角':'八境山水全景'}/>}
      {(!ready||mode==='far')&&regions.map((r,i)=><button key={r.id} type="button" className="wd-pin" data-realm={r.id}
        ref={el=>{pins.current[i]=el;}} style={{'--x':r.pos[0]+'%', '--y':r.pos[1]+'%'}}
        onClick={()=>openRegion(r.id)} aria-pressed={r===region}
        aria-label={(home?'进入第'+numerals[i+1]+'境，':'')+r.place+'，'+r.skill+'，已破 '+scores[r.id]+' / '+r.moves.length+' 招'}>
        <i>{!home&&relics.includes(r.id)?<Icon name="check" size={15}/>:numerals[i+1]}</i>
        {home&&relics.includes(r.id)&&<span className="wd-complete" aria-hidden="true"><Icon name="check" size={13}/></span>}
        <strong>{r.place}</strong><small>{r.skill}</small>
      </button>)}
    </div>
    {ready&&roam&&<Compass {...{relics,index}} open={()=>changeMode('far')}/>}
    {!issue&&<div className="wd-weatherbar">
      {home&&ready&&close&&<button className="wd-aerial" type="button" onClick={()=>changeMode('far')}>
        <Icon name="map" size={16}/>返回全景
      </button>}
      {home&&ready&&!roam&&<button className="wd-ride" type="button" onClick={()=>changeMode('roam')}>
        <Icon name="compass" size={16}/>自由御剑
      </button>}
      {home&&ready&&mode==='far'&&<button type="button" className="wd-tour" onClick={()=>{setMode('near');cruise(true);}}>自动巡游</button>}
      {(!home||!active||ready&&mode==='far')&&<button type="button" className="wd-3d" onClick={()=>changeMode(active?'scroll':home?'far':'roam')}>
        <Icon name={active?'map':'cube'} size={17}/>{active?'水墨图':home?'3D 全景':'3D 巡境'}
      </button>}
      {ready&&roam&&<button type="button" className="wd-tour" onClick={()=>{setMode('near');cruise(true);}}>自动巡游</button>}
      {!home&&ready&&!roam&&<button type="button" className="wd-aerial" onClick={()=>changeMode('roam')}>返回御剑</button>}
      <label><Icon name={hour>1.5?'moon':'sun'} size={16}/>
        <select aria-label="八境时辰" value={clock} onChange={e=>setClock(e.target.value)}>
          <option value="auto">随修炼 · {hours[Math.round(autoHour)]}</option>
          {hours.map((name,i)=><option key={i} value={i}>{name}</option>)}
        </select>
      </label>
    </div>}
    {ready&&roam&&<Riding {...{region,flight,encounter,progress}}/>}
    {issue&&<button className="wd-mountain-message" type="button" onClick={()=>setIssue(false)}>
      3D 暂不可用，仍可点图选境　×</button>}
    {ready&&close&&<div className="wd-flybar">
      <button type="button" aria-label="上一境" onClick={()=>{cruise(false);step(-1);}}><Icon name="back" size={16}/></button>
      {home?<button type="button" className="wd-enter" aria-label={'进入'+region.place+' · '+region.skill}
        onClick={()=>openRegion(region.id)}>进入<b aria-live="polite">{region.place}</b></button>:
        <b aria-live="polite">{region.place}</b>}
      <button type="button" aria-label="下一境" onClick={()=>{cruise(false);step(1);}}><Icon name="arrow" size={16}/></button>
      <button type="button" aria-pressed={tour} onClick={()=>cruise(!tour)}>{tour?'暂停巡游':'自动巡游'}</button>
    </div>}
  </div>;
}
