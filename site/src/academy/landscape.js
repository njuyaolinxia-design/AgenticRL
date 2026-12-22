// Start with the fully usable illustrated chart. Swap to a river-level view
// only after the same scene used by the tour has painted several steady frames.
import {useEffect,useRef,useState} from 'react';

export function useLandscape(art,stop,levels,covered,light,preview){
  const engine=useRef();
  const [mode,setMode]=useState('poster');
  const live=mode==='river';
  const current=useRef({stop,levels,covered,mode,light,preview});
  const grades=levels.join('');
  useEffect(()=>{
    current.current={stop,levels,covered,mode,light,preview};
    engine.current?.goTo(stop);
    engine.current?.updateLights(levels);
    engine.current?.setLight(light,preview);
    engine.current?.sync();
  },[stop,grades,covered,mode,light,preview]);

  useEffect(()=>{
    const el=art.current;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let idle,observer,closed=false,requested=false,visible=true,generation=0;
    function release(){
      generation++;
      engine.current?.dispose();
      engine.current=null;
    }
    function fail(){
      if(closed)return;
      release();
      setMode('poster');
    }
    function sync(){
      const {covered,mode}=current.current;
      engine.current?.pause(!visible||covered||mode==='map'||document.hidden);
    }
    async function start(){
      idle=null;
      if(closed||requested||!visible||document.hidden)return;
      requested=true;
      if(!window.WebGL2RenderingContext||!window.ResizeObserver)return;
      const attempt=++generation;
      const canvas=document.createElement('canvas');
      const options={alpha:false,antialias:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true};
      let context;
      try{context=canvas.getContext('webgl2',options);}catch{return;}
      if(!context)return;
      const drop=()=>context.getExtension('WEBGL_lose_context')?.loseContext();
      if(motion.matches||navigator.connection?.saveData){
        drop();
        setMode('manual');
        return;
      }
      try{
        const {createVoyage}=await import('./voyage.js');
        if(closed||attempt!==generation){drop();return;}
        const home={canvas,context,marker:el.querySelector('.dock-label'),fail,
          ready(){if(!closed&&attempt===generation)setMode('river');}};
        const {stop,levels,light,preview}=current.current;
        const view=createVoyage(el.querySelector('.river-canvas'),stop,false,{home,levels,light,preview});
        engine.current={...view,sync};
        sync();
      }catch{
        drop();
        if(attempt===generation)fail();
      }
    }
    function queue(){
      sync();
      if(requested||idle!=null||!visible||document.hidden)return;
      if(window.requestIdleCallback)idle=window.requestIdleCallback(start,{timeout:1100});
      else idle=window.setTimeout(start,80);
    }
    function change(){
      fail();
      requested=false;
      queue();
    }
    if(window.IntersectionObserver){
      visible=false;
      observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;queue();});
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
  return {live,canTour:mode!=='poster',canSwitch:live||mode==='map',
    toggle:()=>setMode(live?'map':'river'),disable:()=>{
      engine.current?.dispose();
      engine.current=null;
      setMode('poster');
    }};
}
