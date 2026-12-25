import Companion, {StoryBand} from '../academy/story/Companion';
import React, {useState, useRef} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {useHistory, useLocation} from '@docusaurus/router';
import {Dialog, Icon} from '../academy/common';
import Voyage from '../academy/BoatTour';
import {regions, byId, nextRank, totalMoves} from '../academy/world/regions';
import {visit, clearWorld} from '../academy/world/progress';
import {Atlas, Seal, Star} from '../academy/world/Atlas';
import Battle from '../academy/world/Battle';
import Trial from '../academy/world/Trial';
import {useCurriculum} from '../academy/useCurriculum';
import {useToday} from '../academy/useToday';
import {dailyStatus} from '../academy/studyClock';
import {PeakReport} from '../academy/world/Peak.jsx';
import '../academy/world/world.css';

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

export default function World() {
  const curriculum = useCurriculum();
  const {world:progress, course:{levels}, saved, temporary} = curriculum;
  const {pathname, search, state} = useLocation();
  const history = useHistory();
  const params = new URLSearchParams(useIsBrowser()?search:'');
  const requested = byId(params.get('realm'));
  const region = requested || byId(progress.at);
  const asked=requested&&params.get('trial')==='1';
  const testing=asked&&progress.scores[region.id]===region.moves.length;
  const focus=params.get('focus');
  const focusQuestion=/^[0-4]$/.test(focus)?Number(focus):undefined;
  const playing = !asked&&requested && params.get('battle')==='1';
  const daily=dailyStatus(saved.clock,useToday());
  const requestedMove = params.get('move');
  const [clock,setClock]=useState('auto');
  const [overlay, setOverlay] = useState('');
  const [view, setView] = useState('roam');
  const position=useRef(null);
  const travel={view,setView,position,paused:!!overlay};
  const close = ()=>setOverlay('');
  const mentor=id=>params.get('mentor')===id?'&mentor='+id:'';
  function select(id) {
    close();
    history.replace({pathname, search:'?realm='+id+mentor(id)});
  }
  function start(id,replay=false) {
    if(params.get('realm')!==id)history.replace({pathname,search:'?realm='+id});
    visit(id);
    history.push({pathname, search:'?realm='+id+'&battle=1'+mentor(id)+(replay?'&replay=1':''), state:{fromAtlas:true}});
  }
  function exit() {
    if(state?.fromAtlas) history.goBack();
    else select(region.id);
  }
  function advanceReview(n) {
    // Preserve the requested move on refresh without adding a back step per question.
    const query = new URLSearchParams(search);
    query.set('move', n);
    history.replace({pathname, search:'?'+query, state});
  }
  return <Layout title="AI Infra 江湖 · 八境历练" description="第一卷「山河问道」聚焦强化学习系统（RL Infra）。从问津渡划船到问道峰验证训练方案，沿途与八位守关灵兽过招。">
    <main className="arl-wrap wd-world">
      <header className="wd-heading">
        <div>
          <div className="wd-title">
            <h1 className="arl-brush"><span>AI Infra</span> 江湖</h1>
            <p>第一卷 · 山河问道<span> · RL Infra</span></p>
          </div>
          <span>八境</span>
        </div>
        <div className="wd-record">
          <div><strong>{progress.level}</strong><small>修炼 {progress.solved} / {totalMoves} 招</small>
            <progress aria-label="修炼进度" value={progress.solved} max={totalMoves}/></div>
          <button type="button" className="wd-btn" aria-haspopup="dialog" onClick={()=>setOverlay('bag')}>
            <Icon name="seal" size={18}/>法宝囊 {progress.relics.length}/8
          </button>
        </div>
      </header>
      {!testing&&!playing&&<nav className="wd-duty" aria-label="今日修炼">
        <Link to="/progress/#training"><Icon name="sun" size={16}/> 今日修炼 {daily.count}/3</Link>
        <Link to="/growth/"><Icon name="compass" size={16}/>修炼者成长</Link>
        <Link to="/progress/?view=trials#training"><Icon name="seal" size={16}/> 突破考核 {progress.passed.length}/8 <Icon name="arrow" size={15}/></Link>
      </nav>}
      {!testing&&!playing&&<Companion stage="battle" activity={region.id} onStart={()=>start(region.id)}/>}
      {asked&&!testing&&<p className="wd-lock" role="status">先在{region.place}破完 {region.moves.length} 招，再来挑战突破考核。还差 {region.moves.length-progress.scores[region.id]} 招。</p>}
      {temporary&&<p role="status">无法使用浏览器存储，本次修炼仅在当前页面有效。</p>}
      {overlay==='unavailable'&&<p role="status">当前设备无法开启 3D 行舟，仍可在山河图上挑战八境。</p>}
      {testing?<Trial key={search} {...{region,progress,focusQuestion}} onExit={()=>select(region.id)} onSelect={select}/>:
        playing?<Battle key={search} replay={params.get('replay')==='1'} {...{region,progress,requestedMove}}
        advanceReview={requestedMove!==null&&params.get('replay')!=='1'?advanceReview:null} choose={select} exit={exit}/>:
        <Atlas {...{region,curriculum,select,start,clock,setClock,travel}} sail={()=>setOverlay('voyage')}/>}
      {!playing&&!testing&&!mentor(region.id)&&<StoryBand compact saved={saved} world={progress}/>}
      {!playing&&!testing&&region.id==='peak'&&progress.scores.peak===region.moves.length&&<PeakReport/>}
      {!temporary&&<div className="wd-foot">进度保存在本浏览器。<Link to="/progress/">查看修炼手记 →</Link></div>}
      {overlay==='bag'&&<Bag {...{progress,close}} choose={select} reset={()=>{position.current=null;clearWorld();select('ferry');}}/>}
      {overlay==='voyage'&&<Voyage initial={1} levels={levels} onClose={close} onFailure={()=>setOverlay('unavailable')}/>}
    </main>
  </Layout>;
}
