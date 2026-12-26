import React,{useEffect,useState,useRef} from 'react';
import Layout from '@theme/Layout';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {useHistory,useLocation} from '@docusaurus/router';
import {Icon,Dialog} from './common';
import {useCurriculum} from './useCurriculum';
import {byId,regions,nextRank,totalMoves} from './world/regions';
import {Seal,Star} from './world/Atlas';
import {clearWorld,visit} from './world/progress';
import MountainStage from './world/MountainStage';
import Battle from './world/Battle';
import Trial from './world/Trial';
import {PeakReport} from './world/Peak.jsx';
import Companion from './story/Companion';
import Voyage from './BoatTour';
import Welcome,{seenIntro} from './welcome/Welcome';
import {roomSteps,bookmarkRoom,lastRoom,resumeRoom} from './roomRoute';
import RealmRoom from './room/RealmRoom';
import painting from '../../static/img/eight-realms.webp';
import './world/world.css';
import './Campus.css';

function Bag({progress, close, choose, reset}) {
  const {relics, scores, level} = progress;
  const [confirm, ask] = useState(false);
  const until = nextRank(progress.passed.length,progress.floor);
  return <Dialog title="法宝囊" onClose={close}>
    <div className="wd-bag">
      <h2>法宝囊 · {level}</h2>
      <p>通关得法宝，突破得道印。已获 {progress.passed.length} / 8 枚道印。{until?'再得 '+until.need+' 枚道印，晋入'+until.name+'。':'八境突破，已成大师。'}</p>
      {progress.floor>progress.passed.length&&<p>原有境界已保留，旧版法印可继续使用。</p>}
      <Link className="arl-link wd-journal" to="/progress/?view=trials#training" onClick={close}>查看八境突破考核 <Icon name="arrow" size={16}/></Link>
      <Link className="arl-link wd-journal" to="/growth/#relics" onClick={close}>
        {progress.equipped?'已佩戴'+byId(progress.equipped).reward+' · 更换法宝':'佩戴法宝，辅助实战委托'} <Icon name="arrow" size={16}/>
      </Link>
      <p className="wd-star"><Star/> 一击破招 {progress.perfect} / {totalMoves}　每招首次出手答对就能点星，重玩可补。</p>
      <Link className="arl-link wd-journal" to="/progress/" onClick={close}>
        <Icon name="book" size={16}/>修炼手记 · 查看薄弱点与下一步<Icon name="arrow" size={16}/>
      </Link>
      {progress.inherited.length>0&&<p>旧版法印已保留。点选标有「待补练」的区域，即可继续新招。</p>}
      {regions.map(r=>{
        const earned = relics.includes(r.id);
        return <button type="button" key={r.id} onClick={()=>choose(r.id)} data-earned={earned}>
          <Seal region={r}/><span><b>{r.reward} · {r.place}{progress.inherited.includes(r.id)?' · 待补练':''}</b>
            <small>{earned?(progress.passed.includes(r.id)?'已得道印 · ':progress.inherited.includes(r.id)?'待补招 · ':'可考核 · ')+r.power:'已破 '+scores[r.id]+' / '+r.moves.length+' 招，首胜获得'}</small></span>
          <Icon name="arrow" size={17}/>
        </button>;
      })}
      {confirm?<div><p>清空本浏览器的八境进度、随身法宝、突破道印和手记中的八境对战记录及今日战绩？入门六关及印谱会保留。</p>
        <div className="wd-actions">
          <button type="button" className="wd-btn" onClick={()=>ask(false)}>取消</button>
          <button type="button" className="wd-btn" onClick={reset}>确认清空八境</button>
        </div></div>:
        <button type="button" className="wd-forget" onClick={()=>ask(true)}>清空八境进度</button>}
    </div>
  </Dialog>;
}

function Directory({sail,course}){
  return <details className="campus-directory">
    <summary><Icon name="book" size={19}/>找课程与工具 <small>按主题查阅</small><Icon name="chevron" size={16}/></summary>
    <div>
      <section><b>读课与查先修</b>
        <Link to="/journey/">入门六关 · 点灯 {course.count}/6</Link>
        <Link to="/systems/">系统实战</Link>
        <Link to="/infra/">工程进阶</Link>
        <Link to="/map/">知识目录与先修</Link>
        <Link to="/glossary/">术语小测</Link>
        <Link to="/library/">视频与教材</Link>
      </section>
      <section><b>动手做项目</b>
        <Link to="/foundations/">零基础预备课</Link>
        <Link to="/volume/#workshop">小船训练项目</Link>
        <Link to="/missions/">宗门任务</Link>
        <Link to="/practice/">框架实践</Link>
        <Link to="/docs/labs/verl-reissue/">可靠性实验</Link>
      </section>
      <section><b>师徒与修炼</b>
        <Link to="/tutor/">智能师父答疑</Link>
        <Link to="/story/">师徒同行</Link>
        <Link to="/growth/">修炼者成长</Link>
        <Link to="/progress/#training">复习与突破考核</Link>
        <button type="button" onClick={sail}>3D 行舟赏景</button>
      </section>
    </div>
  </details>;
}

export default function Campus({legacy=false}){
  const browser=useIsBrowser(),history=useHistory();
  const {pathname,search,hash,state}=useLocation();
  const curriculum=useCurriculum();
  const {world:progress,course,saved,temporary}=curriculum;
  const params=new URLSearchParams(browser?search:'');
  const requested=byId(params.get('realm'));
  const asked=requested&&params.get('trial')==='1';
  const testing=asked&&progress.scores[requested.id]===requested.moves.length;
  const playing=requested&&!asked&&params.get('battle')==='1';
  const mentor=requested&&params.get('mentor')===requested.id;
  const stageId=requested?.id;
  const step=roomSteps.includes(params.get('step'))?params.get('step'):asked?'battle':'read';
  const inRoom=!!requested&&!playing&&!testing;
  const [overlay,show]=useState('');
  const [deferMap,setDeferMap]=useState(true);
  const [clock,setClock]=useState('auto');
  const [view,setView]=useState('far');
  const [selected,select]=useState(null);
  const [mark,setMark]=useState(null);
  const position=useRef(null),map=useRef(null);
  const resume=resumeRoom(mark,saved,progress);
  const region=requested||byId(selected)||resume?.region||byId(progress.at)||regions[0];
  const travel={view,setView,position,defer:deferMap,paused:!!overlay||inRoom};
  const close=()=>show('');
  const links=useBrokenLinks();
  for(const anchor of ['room','atlas'])links.collectAnchor(anchor);

  useEffect(()=>{
    setMark(lastRoom());
    // Keep shader compilation off the first visitor's path into the lesson.
    if(!legacy&&!stageId&&(!search&&!hash||params.get('guide')==='1')&&!seenIntro())show('intro');
    else setDeferMap(false);
  },[]);
  useEffect(()=>{
    if(!browser||params.get('guide')!=='1')return;
    show('intro');
    const query=new URLSearchParams(search);
    query.delete('guide');
    history.replace({pathname,search:query.toString(),hash});
  },[browser,pathname,search,hash,history]);
  useEffect(()=>{
    if(!inRoom)return;
    setDeferMap(false);
    setView('far');
    if(step==='battle')visit(stageId);
    bookmarkRoom(stageId,step);
    setMark({id:stageId,step});
    select(stageId);
    const frame=requestAnimationFrame(()=>{
      const room=document.getElementById('room');
      room?.focus({preventScroll:true});
      room?.scrollIntoView({block:'start'});
      // Leave room for the first control above a sticky action bar on short screens.
      room?.querySelector('[data-show-on-entry]')?.scrollIntoView({block:'nearest'});
    });
    return ()=>cancelAnimationFrame(frame);
  },[stageId,step,inRoom]);

  function go(id,next='read'){
    close();
    if(!byId(id))return;
    const method=inRoom?'replace':'push';
    history[method]({pathname,search:'?realm='+id+'&step='+next+(mentor&&id===stageId?'&mentor='+id:''),hash:'#room',state:{fromRoom:true}});
  }
  function back(){
    close();
    setView('far');
    history.replace({pathname,state:{fromRoom:true}});
    requestAnimationFrame(()=>{
      map.current?.focus({preventScroll:true});
      map.current?.scrollIntoView({block:'start'});
    });
  }
  const zoomTimer=useRef(null);
  useEffect(()=>()=>clearTimeout(zoomTimer.current),[search]);
  function enter(id,next='read'){
    clearTimeout(zoomTimer.current);
    select(id);
    const animate=map.current?.querySelector('.wd-stage[data-mode="far"]')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!animate||inRoom){go(id,next);return;}
    setView('near');
    zoomTimer.current=setTimeout(()=>go(id,next),580);
  }
  function chooseGuide(begin){
    close();
    // A first visit already has an interactive painting. Zoom to the ferry
    // without downloading a scene that'll immediately be unmounted.
    if(begin&&deferMap&&map.current?.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const frame=map.current.querySelector('.wd-layer');
      frame.style.transformOrigin=regions[0].pos.map(n=>n+'%').join(' ');
      frame.animate([{transform:'scale(1)'},{transform:'scale(1.13)'}],
        {duration:320,fill:'forwards',easing:'ease-out'});
      zoomTimer.current=setTimeout(()=>go('ferry'),320);
      return;
    }
    setDeferMap(false);
    if(begin)enter('ferry');
    else if(inRoom)back();
    else requestAnimationFrame(()=>map.current?.querySelector('.wd-pin')?.focus({preventScroll:true}));
  }
  function start(id){
    go(id,'battle');
  }
  function advanceReview(n){
    const query=new URLSearchParams(search);
    query.set('move',n);
    history.replace({pathname,search:query.toString(),state});
  }
  const move=params.get('move'),focus=params.get('focus');
  const label=resume?'继续'+resume.region.place+' · '+['讲解','实验','闯关','代码'][roomSteps.indexOf(resume.step)]:'从问津渡开始';
  const title=legacy?'AI Infra 江湖 · 八境历练':'从零搭建强化学习系统 · RL Infra';
  return <Layout title={requested?region.place+' · '+region.skill:title} noFooter
    description="问道 AI Infra 第一卷 · 山河问道。通过八境学习强化学习基础设施（RL Infra），从一次划船决策到搭建、排查与优化训练系统。">
    <Head><link rel="preload" href={painting} as="image"/></Head>
    <main className="arl-wrap wd-world campus">
      {temporary&&<p role="status">当前只能临时保存进度，刷新后可能丢失。</p>}
      {playing||testing?<div className="campus-legacy">
        <button type="button" className="arl-link" onClick={back}><Icon name="back" size={18}/>返回 3D 总图</button>
        <div className="wd-record"><strong>{progress.level}</strong><small>已破 {progress.solved}/{totalMoves} 招</small></div>
        {testing?<Trial key={search} region={region} progress={progress}
          focusQuestion={/^[0-4]$/.test(focus)?Number(focus):undefined}
          onExit={()=>go(region.id,'code')} onSelect={id=>go(id)}/>:
          <Battle key={search} region={region} progress={progress} requestedMove={move} replay={params.get('replay')==='1'}
            advanceReview={move!==null&&params.get('replay')!=='1'?advanceReview:null}
            choose={id=>go(id)} exit={back}/>}
      </div>:<>
        {!inRoom&&<section id="atlas" tabIndex={-1} ref={map} className="campus-atlas" aria-labelledby="campus-title">
          <header className="campus-heading">
            <div>
              <div className="arl-kicker">第一卷 · 山河问道<em/>RL Infra</div>
              <h1 id="campus-title"><span>AI Infra</span> 江湖</h1>
              <p>从一艘小船学起，亲手搭建、排查和优化强化学习训练系统。</p>
            </div>
            <button type="button" className="arl-btn campus-start" onClick={()=>enter(resume?.region.id||'ferry',resume?.step)}>
              {label} <Icon name="arrow" size={18}/>
            </button>
          </header>
          <div className="campus-land">
            <MountainStage home region={region} progress={progress} travel={travel} clock={clock} setClock={setClock}
              select={(id,action)=>action==='enter'?enter(id):select(id)} start={start}/>
          </div>
          <div className="campus-caption">
            <span>点地名进课堂，<span>学概念、做实验、闯关、读代码。</span></span>
            <button type="button" className="arl-link" onClick={()=>show('bag')} aria-haspopup="dialog"><Icon name="seal" size={17}/>
              {progress.level} · 法宝 {progress.relics.length}/8</button>
          </div>
          <Directory course={course} sail={()=>show('voyage')}/>
          {overlay==='unavailable'&&<p role="status">这台设备暂时无法开启行舟，仍可在总图选择八境。</p>}
        </section>}
        {inRoom&&<>
          {asked&&<p className="wd-lock" role="status">先在{region.place}破完 {region.moves.length} 招，再来参加突破考核。</p>}
          {mentor&&<Companion stage="battle" activity={region.id} onStart={()=>start(region.id)}/>}
          <RealmRoom key={region.id} id={region.id} {...{step,go,curriculum,back}}/>
          {step==='code'&&region.id==='peak'&&progress.scores.peak===region.moves.length&&<PeakReport/>}
        </>}
      </>}
      {overlay==='intro'&&<Welcome onChoose={chooseGuide}/>}
      {overlay==='bag'&&<Bag progress={progress} close={close} choose={id=>go(id,'battle')} reset={()=>{position.current=null;clearWorld();select('ferry');close();}}/>}
      {overlay==='voyage'&&<Voyage initial={1} levels={course.levels} onClose={close} onFailure={()=>show('unavailable')}/>}
    </main>
  </Layout>;
}
