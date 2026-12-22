import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {course,Icon,numerals} from './common';
import {lessons} from './lessons';
import {landmarks,width,height} from './landmarks';
import Voyage from './BoatTour';
import './Panorama.css';

const variants=['wide','mid','small'];
const pct=(x,total)=>(100*x/total)+'%';

// Until enhancement the links work like ordinary course links, including
// opening in another tab. On touch screens the first tap only previews.
function Sign({lesson,level,active,select,pin}){
  const {id,scene,title,concept}=lesson;
  const open=id===active;
  const ref=useRef();
  const point=landmarks[id-1];
  const style={};
  variants.forEach((size,i)=>{
    const [x,y]=point[3+i];
    style['--'+size+'-x']=pct(x,width);
    style['--'+size+'-y']=pct(y,height);
  });
  const url=useBaseUrl(course(id));
  return <div ref={ref} style={style}
    className={'map-sign sign-'+id+(open?' revealed':'')+(level===2?' stamped':'')}
    onPointerEnter={e=>{if(e.pointerType==='mouse')select(id);}}
    onPointerLeave={e=>{if(e.pointerType==='mouse'&&!ref.current.contains(document.activeElement))select(0);}}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)&&open)select(0);}}>
    <a className="sign-face" href={url} role="button" aria-expanded={open} aria-controls={'preview-'+id}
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
      <div>{title}</div>
      <Link to={course(id)} aria-label={(level===2?'重温':'进入')+scene}>
        {level===2?'重温本关':'进入本关'} <Icon name="arrow" size={17}/>
      </Link>
    </div>
  </div>;
}

function InkLines({active,pin,select}){
  return <svg className="ink-lines" aria-hidden="true" viewBox={'0 0 '+width+' '+height}>
    <defs>
      <radialGradient id="golden-light"><stop stopColor="#fff5b6" stopOpacity=".78"/><stop offset="1" stopColor="#ffe292" stopOpacity="0"/></radialGradient>
    </defs>
    {landmarks.map(([x,y,depth,wide,mid,small,path],i)=>
      <g key={i} className={'sign-thread'+(active===i+1?' lit':'')}>
        <path className="thread-path" d={path} pathLength="100"/>
        <g className="moving-thread"
          onPointerEnter={e=>{if(e.pointerType==='mouse')select(i+1);}}
          onPointerLeave={e=>{if(e.pointerType==='mouse')select(0);}}
          onClick={()=>pin(i+1)}>
          <ellipse className="lit-eaves" fill="url(#golden-light)" cx={x} cy={y} rx="116" ry="69"/>
          {[wide,mid,small].map(([a,b],j)=><line key={j} className={'stem '+variants[j]} x1={x} y1={y} x2={a} y2={b} vectorEffect="non-scaling-stroke"/>)}
          <circle className="post-hit" cx={x} cy={y} r="34"/>
          <circle className="post-light" cx={x} cy={y} r="6.5"/>
        </g>
      </g>)}
  </svg>;
}

// The poster, routes and six links are server-rendered. No canvas work on
// hidden tabs or outside the viewport. Reduced motion still allows manual touring.
function useLandscape(art,active,visiting){
  const engine=useRef();
  const [roam,setRoam]=useState(false);
  useEffect(()=>{
    const el=art.current;
    let observer,closed=false,started=false,visible=true,idle,generation=0;
    let failed=false;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const saving=navigator.connection?.saveData;
    function release(){
      el.classList.remove('in-depth');
      engine.current?.dispose();
      engine.current=null;
    }
    function fail(){
      if(closed)return;
      failed=true;
      release();
      setRoam(false);
    }
    function start(){
      idle=null;
      if(closed||started||failed||!visible||document.hidden)return;
      started=true;
      if(!window.WebGL2RenderingContext||!window.ResizeObserver)return;
      const attempt=++generation;
      const canvas=document.createElement('canvas');
      const options={alpha:true,antialias:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true};
      let context;
      try{context=canvas.getContext('webgl2',options);}catch{return;}
      if(!context)return;
      const drop=()=>context.getExtension('WEBGL_lose_context')?.loseContext();
      if(motion.matches||saving){
        drop();
        setRoam(true);
        return;
      }
      import('./landscape').then(({createLandscape})=>{
        if(closed||motion.matches||generation!==attempt){drop();return;}
        engine.current=createLandscape(el,canvas,context,()=>{
          if(!closed){el.classList.add('in-depth');setRoam(true);}
        },fail);
        engine.current.pause(!visible);
      }).catch(()=>{drop();fail();});
    }
    function queue(){
      if(started||idle!=null||!visible||document.hidden)return;
      if(window.requestIdleCallback)idle=window.requestIdleCallback(start,{timeout:1400});
      else idle=window.setTimeout(start,90);
    }
    function change(){
      generation++;
      release();
      started=false;
      queue();
    }
    if(window.IntersectionObserver){
      visible=false;
      observer=new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting;
        engine.current?.pause(!visible);
        queue();
      });
      observer.observe(el);
    }else queue();
    motion.addEventListener('change',change);
    document.addEventListener('visibilitychange',queue);
    return ()=>{
      closed=true;
      observer?.disconnect();
      if(window.cancelIdleCallback)window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      motion.removeEventListener('change',change);
      document.removeEventListener('visibilitychange',queue);
      release();
    };
  },[]);
  useEffect(()=>{engine.current?.highlight(active);},[active]);
  useEffect(()=>{engine.current?.cover(visiting);},[visiting]);
  return [roam,()=>setRoam(false)];
}

export default function Panorama({river,levels,next}){
  const art=useRef();
  const [active,select]=useState(0);
  const [fixed,fix]=useState(0);
  const [visit,tour]=useState(0);
  const [roam,disable]=useLandscape(art,active,Boolean(visit));
  const closeTimer=useRef();
  useEffect(()=>()=>clearTimeout(closeTimer.current),[]);
  function hover(id){
    clearTimeout(closeTimer.current);
    if(id)select(id);
    else closeTimer.current=setTimeout(()=>select(fixed),150);
  }
  function pin(id){
    clearTimeout(closeTimer.current);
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
      }else if(e.target.closest?.('.map-sign,.sign-thread'))return;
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
    <section className="academy-stage" aria-labelledby="school-name">
      <div className="scroll-heading">
        <div className="arl-kicker">RL INFRA <em/> 强化学习基础设施</div>
        <h1 id="school-name" className="arl-brush">问道书院<span className="hero-mark" aria-hidden="true">入门</span></h1>
        <p>从一叶小舟开始，读懂 AI 如何在尝试中学习。</p>
        <div className="hero-actions">
          <Link className="arl-btn" to={next?course(next):'/journey/'}>
            {!next?'回顾六关':levels.some(Boolean)?'继续闯关':'开始闯关'}<Icon name="arrow" size={20}/>
          </Link>
          <Link to="/journey/" className="catalog-link"><Icon name="book" size={18}/>六关目录</Link>
        </div>
      </div>
      <div className="river-stage" aria-label="山水选关" role="group">
        <div className="scroll-art" ref={art}>
          <img src={river} alt="红篷船停在溪口，过了石桥，沿山路可登上书院" fetchPriority="high"/>
          <svg className="poster-kiosk" aria-hidden="true" viewBox="0 0 2001 786">
            <g transform="translate(811 447)">
              <path d="M-24 48H24V54H-24Z" fill="#b5a589"/>
              <path d="M-17 21V49M17 21V49M-6 21V48M6 21V48" stroke="#925637" strokeWidth="3"/>
              <path d="M-26 21Q-18 26 0 5Q18 26 26 21L19 26H-19Z" fill="#485550"/>
              <path d="M0 2V8M-22 25H22" stroke="#584631" strokeWidth="3"/>
            </g>
          </svg>
          <div className="river-atmosphere" aria-hidden="true"/>
          <div className="river-canvas" aria-hidden="true"/>
          <InkLines active={active} pin={pin} select={hover}/>
          {lessons.map(lesson=><Sign key={lesson.id} {...{lesson,active,pin}}
            select={hover} level={levels[lesson.id-1]}/>)}
        </div>
        {roam&&<button className="enter-voyage" aria-haspopup="dialog" onClick={()=>tour(fixed||next||1)}><Icon name="cube" size={18}/>自由漫游</button>}
      </div>
    </section>
    {visit>0&&<Voyage initial={visit} onClose={()=>tour(0)} onFailure={()=>{tour(0);disable();}}/>}
    <nav className="fast-track" aria-label="进阶直达">
      <span><Icon name="compass" size={20}/>已有 RL 基础？</span>
      {[
        ['/systems/','系统实战'],['/infra/','工程进阶'],
        ['/docs/frameworks/verl/intro/','verl 教程'],['/docs/frameworks/uni-agent/intro/','Uni-Agent 教程']
      ].map(([url,label])=><Link key={url} to={url}>{label}<Icon name="arrow" size={16}/></Link>)}
    </nav>
  </>;
}
