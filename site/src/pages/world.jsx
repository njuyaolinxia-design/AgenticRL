import React, {useEffect, useState, useRef, useSyncExternalStore} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {useHistory, useLocation} from '@docusaurus/router';
import {Dialog, Icon, useProgress} from '../academy/common';
import Voyage from '../academy/BoatTour';
import {regions, byId, nextRank, totalMoves} from '../academy/world/regions';
import {describe, subscribe, serverSnapshot, snapshot, visit, clearWorld, isTemporary} from '../academy/world/progress';
import {Atlas, Seal, Star, Study} from '../academy/world/Atlas';
import Battle from '../academy/world/Battle';
import {PeakReport} from '../academy/world/Peak.jsx';
import '../academy/world/world.css';

function Bag({progress, close, choose, reset}) {
  const {relics, scores, level} = progress;
  const [confirm, ask] = useState(false);
  const until = nextRank(relics.length);
  return <Dialog title="法宝囊" onClose={close}>
    <div className="wd-bag">
      <h2>法宝囊 · {level}</h2>
      <p>{until?'再收集 '+until.need+' 枚不同的法印，晋入'+until.name+'。':progress.next?'八印齐聚，还有 '+(totalMoves-progress.solved)+' 招可以补练。':'八境通关，已集齐全部法印。'}
        境界记录地图探索进度，重玩保留最高进度。</p>
      <p className="wd-star"><Star/> 一击破招 {progress.perfect} / {totalMoves}　每招首次出手答对就能点星，重玩可补。</p>
      <Link className="arl-link wd-journal" to="/progress/" onClick={close}>
        <Icon name="book" size={16}/>修炼手记 · 查看薄弱点与下一步<Icon name="arrow" size={16}/>
      </Link>
      {progress.inherited.length>0&&<p>旧版法印已保留。点选标有「待补练」的区域，即可继续新招。</p>}
      {regions.map(r=>{
        const earned = relics.includes(r.id);
        return <button type="button" key={r.id} onClick={()=>choose(r.id)} data-earned={earned}>
          <Seal region={r}/><span><b>{r.reward} · {r.place}{progress.inherited.includes(r.id)?' · 待补练':''}</b>
            <small>{earned?r.power:'已破 '+scores[r.id]+' / '+r.moves.length+' 招，首胜获得'}</small></span>
          <Icon name="arrow" size={17}/>
        </button>;
      })}
      {confirm?<div><p>清空本浏览器的八境进度、法宝和手记中的八境对战记录？书院六关及印谱会保留。</p>
        <div className="wd-actions">
          <button type="button" className="wd-btn" onClick={()=>ask(false)}>取消</button>
          <button type="button" className="wd-btn" onClick={reset}>确认清空八境</button>
        </div></div>:
        <button type="button" className="wd-forget" onClick={()=>ask(true)}>清空八境进度</button>}
    </div>
  </Dialog>;
}

export default function World() {
  const saved = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const progress = describe(saved);
  const {levels} = useProgress();
  const {pathname, search, state} = useLocation();
  const history = useHistory();
  const params = new URLSearchParams(useIsBrowser()?search:'');
  const requested = byId(params.get('realm'));
  const region = requested || byId(progress.at);
  const playing = requested && params.get('battle')==='1';
  const requestedMove = params.get('move');
  const [clock,setClock]=useState('auto');
  const [overlay, setOverlay] = useState('');
  const [view, setView] = useState('roam');
  const position=useRef(null);
  const travel={view,setView,position,paused:!!overlay};
  const [temp, setTemp] = useState(false);
  useEffect(()=>setTemp(isTemporary()), [saved]);
  const close = ()=>setOverlay('');
  function select(id) {
    close();
    history.replace({pathname, search:'?realm='+id});
  }
  function start(id,replay=false) {
    if(params.get('realm')!==id)history.replace({pathname,search:'?realm='+id});
    visit(id);
    history.push({pathname, search:'?realm='+id+'&battle=1'+(replay?'&replay=1':''), state:{fromAtlas:true}});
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
  return <Layout title="山河问道 · 八境地图" description="御剑穿行八境，靠近灵兽自动迎战。从问津渡划船、百工坊调闸，到归档塔恢复训练。与八位守关灵兽过招，边玩边学强化学习和 AI 基础设施。">
    <main className="arl-wrap wd-world">
      <header className="wd-heading">
        <div><h1 className="arl-brush">山河问道</h1><span>八境</span></div>
        <div className="wd-record">
          <div><strong>{progress.level}</strong><small>修炼 {progress.solved} / {totalMoves} 招</small>
            <progress aria-label="修炼进度" value={progress.solved} max={totalMoves}/></div>
          <button type="button" className="wd-btn" aria-haspopup="dialog" onClick={()=>setOverlay('bag')}>
            <Icon name="seal" size={18}/>法宝囊 {progress.relics.length}/8
          </button>
        </div>
      </header>
      {temp&&<p role="status">无法使用浏览器存储，本次修炼仅在当前页面有效。</p>}
      {overlay==='unavailable'&&<p role="status">当前设备无法开启 3D 行舟，仍可在山河图上挑战八境。</p>}
      {playing?<Battle key={search} replay={params.get('replay')==='1'} {...{region,progress,requestedMove}}
        advanceReview={requestedMove!==null&&params.get('replay')!=='1'?advanceReview:null} choose={select} exit={exit}/>:
        <Atlas {...{region,progress,select,start,clock,setClock,travel}} sail={()=>setOverlay('voyage')}/>}
      {!playing&&region.id==='peak'&&progress.scores.peak===region.moves.length&&<PeakReport/>}
      <Study region={region}/>
      {!temp&&<div className="wd-foot">破招进度与出手结果保存在本浏览器。<Link to="/progress/">去修炼手记看下一步 →</Link></div>}
      {overlay==='bag'&&<Bag {...{progress,close}} choose={select} reset={()=>{position.current=null;clearWorld();select('ferry');}}/>}
      {overlay==='voyage'&&<Voyage initial={1} levels={levels} onClose={close} onFailure={()=>setOverlay('unavailable')}/>}
    </main>
  </Layout>;
}
