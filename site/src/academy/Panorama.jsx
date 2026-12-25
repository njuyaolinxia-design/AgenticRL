import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Icon,numerals} from './common';
import {lessons} from './lessons';
import {landmarks,width,height} from './landmarks';
import Voyage from './BoatTour';
import {useLandscape} from './landscape';
import {riverTime,hourName,chartLight} from './riverPath';
import {LanternArtwork,Lamp,RiverJourney,Mist} from './RiverLights';
import './Panorama.css';

const variants=['wide','mid','small'];
const pct=(x,total)=>(100*x/total)+'%';

// Until enhancement the links work like ordinary course links, including
// opening in another tab. On touch screens the first tap only previews.
function Sign({lesson,level,resume,encounter,current,active,select,pin,viewed}){
  const {id,scene,title,concept}=lesson;
  const open=id===active;
  const ref=useRef();
  const point=landmarks[id-1];
  const style={};
  variants.forEach((size,i)=>{
    const [x,y]=point[2+i];
    style['--'+size+'-x']=pct(x,width);
    style['--'+size+'-y']=pct(y,height);
  });
  const {path,quiz}=encounter||resume;
  const url=useBaseUrl(path);
  return <div ref={ref} style={style}
    className={'map-sign sign-'+id+(open?' revealed':'')+(level===2?' stamped':'')+(current?' moored':'')+(viewed?' viewed':'')}
    onPointerEnter={e=>{if(e.pointerType==='mouse')select(id);}}
    onPointerLeave={e=>{if(e.pointerType==='mouse'&&!ref.current.contains(document.activeElement))select(0);}}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)&&open)select(0);}}>
    <a className="sign-face" href={url} role="button" aria-current={current?'step':undefined} aria-expanded={open} aria-controls={'preview-'+id}
      onClick={e=>{
        if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
        e.preventDefault();
        pin(id);
      }}
      onKeyDown={e=>{if(e.key===' '){e.preventDefault();pin(id);}}}
      onFocus={e=>{if(e.target.matches(':focus-visible'))select(id);}}>
      <span className="place-name"><b>{numerals[id]}</b><i/>{scene}
        <span className="place-seal" aria-label={['未通关','已答一题','已通关'][level]} role="img">
          {level===2?'印':level===1?'•':''}
        </span>
      </span>
      <span className="place-subject">{concept}</span>
    </a>
    <div className="sign-question" id={'preview-'+id} hidden={!open}>
      <div>{encounter?.title||title}</div>
      <small className="preview-status">{encounter?encounter.hint:level===2?'灯已点亮 · 已获朱印':level===1?'再答对一题即可点灯':'答对两题即可点灯'}</small>
      <Link to={path} aria-label={encounter?.action||((level===2?'重温':quiz?'继续答题，':'进入')+scene)}>
        {encounter?encounter.action:level===2?'重温本关':quiz?'继续答题':'进入本关'} <Icon name="arrow" size={17}/>
      </Link>
    </div>
  </div>;
}

function InkLines({active,pin,select,levels,berth,count,next}){
  return <svg className="ink-lines" aria-hidden="true" viewBox={'0 0 '+width+' '+height}>
    <LanternArtwork/>
    <defs>
      <radialGradient id="golden-light"><stop stopColor="#fff5b6" stopOpacity=".78"/><stop offset="1" stopColor="#ffe292" stopOpacity="0"/></radialGradient>
    </defs>
    <RiverJourney berth={berth} count={count}/>
    {landmarks.map(([x,y,wide,mid,small,path],i)=>
      <g key={i} className={'sign-thread'+(active===i+1?' lit':'')+
        (levels[i]===2?' earned':'')+(i+1===next?' moored':'')}>
        <path className="thread-path" d={path} pathLength="100"/>
        <g className="moving-thread"
          onPointerEnter={e=>{if(e.pointerType==='mouse')select(i+1);}}
          onPointerLeave={e=>{if(e.pointerType==='mouse')select(0);}}
          onClick={()=>pin(i+1)}>
          <ellipse className="lit-eaves" fill="url(#golden-light)" cx={x} cy={y} rx="116" ry="69"/>
          {[wide,mid,small].map(([a,b],j)=><line key={j} className={'stem '+variants[j]} x1={x} y1={y} x2={a} y2={b} vectorEffect="non-scaling-stroke"/>)}
          {levels[i]===2?<Lamp x={x} y={y}/>:<circle className="post-light" cx={x} cy={y} r="6.5"/>}
          <circle className="post-hit" cx={x} cy={y} r="34"/>
        </g>
      </g>)}
  </svg>;
}

function StartHere({task,next,recent,resume}){
  const {first,title,label,path,action,progress,hint,kind}=task;
  const alternative=next&&kind!=='lesson'&&recent!==next;
  const mark=kind==='lesson'?'入门':kind==='battle'?'历练':kind==='trial'?'突破':'实战';
  return <div className="scroll-heading" data-quest={kind}>
    <div className="arl-kicker">{first?'第一卷 · 山河问道':label}</div>
    <h1 id="school-name" className="arl-brush">问道 <span className="hero-name">AI Infra</span><span className="hero-mark" aria-hidden="true">{mark}</span></h1>
    {first&&<p className="hero-subject">从零搭建强化学习系统（RL Infra）</p>}
    <p className="quest-title">{title}</p>
    {first?<ol className="first-steps" aria-label="第一关怎么过">
      <li>选航向</li><li>翻三张卡</li><li>答对两题</li>
    </ol>:<p className="book-progress" aria-live="polite">
      <strong>{progress}</strong><em/>{hint}
    </p>}
    <div className="hero-actions">
      <Link className="arl-btn" to={path}>{action}<Icon name="arrow" size={20}/></Link>
    </div>
    {recent?<Link className="last-course" to={resume(recent).path}>
      上次看到 · {lessons[recent-1].scene}
    </Link>:!!alternative&&<Link className="last-course" to={resume(next).path}>先学第{numerals[next]}关</Link>}
  </div>;
}

export default function Panorama({river,levels,next,count,berth,recent,resume,task}){
  const atFerry=task.id==='ferry';
  const focus=atFerry?1:next;
  const art=useRef();
  const [active,select]=useState(0);
  const [fixed,fix]=useState(0);
  const [visit,tour]=useState(0);
  const [light,setLight]=useState('auto');
  const [destination,sail]=useState(0);
  const scores=levels.join('');
  useEffect(()=>sail(0),[berth,scores]);
  const stop=destination||berth;
  const preview=light==='auto'&&!!destination;
  const hour=riverTime(light,levels,preview?stop-1:null);
  const {live,canTour,canSwitch,toggle,disable}=useLandscape(art,stop,levels,Boolean(visit),light,preview);
  const closeTimer=useRef();
  useEffect(()=>()=>clearTimeout(closeTimer.current),[]);
  function hover(id){
    clearTimeout(closeTimer.current);
    if(id)select(id);
    else closeTimer.current=setTimeout(()=>select(fixed),150);
  }
  function pin(id){
    clearTimeout(closeTimer.current);
    sail(id);
    const next=fixed===id?0:id;
    fix(next);
    select(next);
  }
  useEffect(()=>{
    if(!active&&!fixed)return;
    function close(e){
      if(e.type==='keydown'){
        if(e.key!=='Escape')return;
        if(art.current.contains(document.activeElement))
          art.current.querySelector('.revealed .sign-face')?.focus({preventScroll:true});
      }else if(e.target.closest?.('.map-sign,.sign-thread,.enter-voyage'))return;
      clearTimeout(closeTimer.current);
      select(0);
      fix(0);
    }
    document.addEventListener('pointerdown',close);
    document.addEventListener('keydown',close);
    document.addEventListener('focusin',close);
    return ()=>{
      document.removeEventListener('pointerdown',close);
      document.removeEventListener('keydown',close);
      document.removeEventListener('focusin',close);
    };
  },[active,fixed]);
  return <>
    <section className="academy-stage" aria-labelledby="school-name" data-berth={berth} data-lights={count}
      data-hour={hourName(hour)} style={chartLight(hour)}>
      <StartHere {...{task,next,recent,resume}}/>
      <div ref={art} className={'river-stage'+(live?' sailing':'')} aria-label="山水选关" role="group">
        <div className="scroll-art chart-art">
          <img src={river} alt="红篷船停在溪口，过了石桥，沿山路可登上书院" fetchPriority="high"/>
          <svg className="poster-kiosk" aria-hidden="true" viewBox="0 0 2001 786">
            <g transform="translate(811 447)">
              <path d="M-24 48H24V54H-24Z" fill="#b5a589"/>
              <path d="M-17 21V49M17 21V49M-6 21V48M6 21V48" stroke="#925637" strokeWidth="3"/>
              <path d="M-26 21Q-18 26 0 5Q18 26 26 21L19 26H-19Z" fill="#485550"/>
              <path d="M0 2V8M-22 25H22" stroke="#584631" strokeWidth="3"/>
            </g>
          </svg>
          <div className="dusk-wash" aria-hidden="true"/>
          <Mist levels={levels} count={count}/>
          <InkLines {...{active,pin,levels,berth,count}} next={focus} select={hover}/>
        </div>
        <div className="river-canvas" aria-hidden="true">
          <div data-stop={stop} className={'dock-label'+(levels[stop-1]===2?' aglow':'')}>
            <span>{numerals[stop]} · {lessons[stop-1].scene}</span><i/>
          </div>
        </div>
        <div className="scroll-art waypoints">
          {lessons.map(lesson=><Sign key={lesson.id} {...{lesson,active,pin}}
            select={hover} resume={resume(lesson.id)} level={levels[lesson.id-1]} current={lesson.id===focus} encounter={atFerry&&lesson.id===1?task:null} viewed={live&&lesson.id===stop}/>)}
        </div>
        <div className="river-options">
          <label className="river-light" title="每答对一道新题，天色就晚一些。选站预览沿途天色，选「随进度」回到答题进度。">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
              {hour>=.8?<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>:
                <path d="M2 18h20M5 21h14M6 15a6 6 0 1 1 12 0M12 2v3M3 6l2 2m14 0 2-2M1 14h2m18 0h2"/>}
            </svg>
            <select aria-label="山水时辰" value={preview?'route':light} onChange={e=>{
              const value=e.target.value;
              if(value==='route'){sail(stop);setLight('auto');return;}
              if(value==='auto')sail(0);
              setLight(value);
            }}>
              <option value="auto">随进度 · {hourName(riverTime('auto',levels))}</option>
              <option value="route">沿途 · {hourName(riverTime('auto',levels,stop-1))}</option>
              <option value="dawn">晨雾</option>
              <option value="sunset">晚霞</option>
              <option value="night">月夜</option>
            </select>
          </label>
          {canSwitch&&<button className="switch-atlas" onClick={()=>{
            clearTimeout(closeTimer.current);
            fix(0);select(0);toggle();
          }}><Icon name={live?'map':'cube'} size={17}/>{live?'水墨地图':'3D 行舟'}</button>}
          {canTour&&<button className="enter-voyage" aria-haspopup="dialog" onClick={()=>tour(fixed||stop)}><Icon name="compass" size={18}/>自由漫游</button>}
        </div>
      </div>
    </section>
    {visit>0&&<Voyage initial={visit} levels={levels} light={light} preview={preview} onClose={()=>tour(0)} onFailure={()=>{tour(0);disable();}}/>}
  </>;
}
