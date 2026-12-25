import Companion from '../story/Companion';
import {useCurriculum} from '../useCurriculum';
import {mainQuest} from '../mainQuest';
import {useLocation} from '@docusaurus/router';
import {relicPath} from '../growth/route';
import StudyResult from '../StudyResult';
import React, {useState, useEffect, useRef} from 'react';
import Link from '@docusaurus/Link';
import {Icon, numerals} from '../common';
import {recordAttempt} from '../learning.js';
import {useLearning} from '../useLearning.js';
import {byId, clues, supports, regions, nextRank, openingRound, trialPath} from './regions.js';
import {examples} from './examples.js';
import {defeat, hasStar} from './progress.js';
import {Guardian, Seal, Star} from './Atlas';
import Ferry from './Ferry.jsx';
import Mill from './Mill.jsx';
import Tower from './Tower.jsx';

import Kiln from './Kiln.jsx';
import Gate from './Gate.jsx';
import Lake from './Lake.jsx';
import Bamboo from './Bamboo.jsx';
import Peak, {PeakReport} from './Peak.jsx';

const trials = {ferry:Ferry, mill:Mill, kiln:Kiln, gate:Gate, lake:Lake, bamboo:Bamboo, tower:Tower, peak:Peak};

const bonusHints={
  kiln:['mill',[
    '把一页想成装 16 个词元的盒子。先算一份请求要几盒，再算这些盒子共占多少空间。',
    '两份请求各多出 1 个词元，需要各开一页。这里的最后一页不能借给另一份请求。',
    '把请求分成还在用和已结束两队。只在已结束的队里凑出需要的页数。',
  ]],
  peak:['tower',[
    '先在记录旁标出有效的模型版本。旧卷花的时间也算进总耗时，但不能算成新版的产出。',
    '给每行记两笔账。先看过期的份数占几成，再比较每秒可用的份数。',
    '把机器、题集和并发数各记一列。两份记录只能有并发数这一列不同。',
    '复查时要能找回每次结果，包括退步的那次。保留旧设置才能回滚。',
  ]],
};
function Hints({region, round, ready}) {
  const [open, reveal] = useState(null);
  const items = [['看个例子', examples[region.id][round]], ['看提示', clues[region.id][round]]];
  const bonus=bonusHints[region.id];
  if(bonus&&ready.includes(bonus[0]))items.push([byId(bonus[0]).reward+' · 助阵',bonus[1][round]]);
  return <div className="wd-hints">
    {items.map(([label], i) => <button type="button" key={label} aria-expanded={open===i}
      onClick={() => reveal(open===i ? null : i)}>
      <Icon name={i?'chevron':'book'} size={16}/>{label}
    </button>)}
    {open!==null && <p role="status">{items[open][1]}</p>}
  </div>;
}

function MoveRecord({moveId,embedded}) {
  const {battles} = useLearning();
  const record = battles[moveId];
  return <div className="wd-move-record">
    {record&&<span>本招答对 {record.correct} / {record.attempts} 次</span>}
    <StudyResult item={'battles.'+moveId}/>
    {!embedded&&<Link className="arl-link wd-journal" to="/progress/">修炼手记<Icon name="arrow" size={15}/></Link>}
  </div>;
}

function Prize({region, result, next, choose, exit, progress, continueTo}) {
  const task=mainQuest(useCurriculum());
  const guided=new URLSearchParams(useLocation().search).get('mentor')===region.id;
  const passed=progress.passed.includes(region.id);
  const learnFirst=!passed&&region.id==='ferry'&&task.kind==='lesson'&&task.id<=4;
  const continueRoute=!guided&&(learnFirst||passed);
  const seals=progress.passed.length;
  const goal=nextRank(seals,progress.floor);
  return <div className="wd-prize">
    <div><Seal region={region}/>
      <div><h3>{result.repeat?'再战告捷 · ':result.inherited?'旧印进阶 · ':'获得法宝 · '}{region.reward}</h3>
        <strong>{continueTo?'已通过本境自测':passed?'已获道印，可重考':'已解锁本境突破考核'}</strong></div>
    </div>
    <div className="wd-ascension">
      <div><b>{progress.level} · {seals} / {regions.length} 道印</b>
        <span>{goal?'再得 '+goal.need+' 枚道印，晋入'+goal.name:'已达最高境界'} </span></div>
      <div aria-hidden="true">{regions.map((r,i)=><i key={r.id} data-lit={i<seals}/>)}</div>
    </div>
    <p><b>法宝用法</b>　{region.power}</p>
    <p>{region.tool}</p>
    {continueTo||<>
    {!guided&&learnFirst&&<p>突破会用到估值和折扣，建议学完第四关再考。</p>}
    <Companion stage="battle" activity={region.id}/>
    {region.id==='peak'&&<PeakReport/>}
    {!next&&<p>已集齐八件法宝。想晋级，去参加各境的突破考核。想动手做项目，去问道峰的随行课。</p>}
    {continueRoute&&<Link className="wd-btn wd-primary wd-main-task" to={task.path}>{task.action} <Icon name="arrow" size={16}/></Link>}
    {!continueRoute&&!guided&&<Link className="wd-btn wd-primary wd-challenge" to={trialPath(region.id)}>突破考核 <Icon name="seal" size={16}/></Link>}
    <details className="wd-alternatives">
      <summary>佩戴法宝或另选去处</summary>
      <div className="wd-actions">
        {(continueRoute||guided)&&<Link className="wd-btn wd-challenge" to={trialPath(region.id)}>突破考核 <Icon name="seal" size={16}/></Link>}
        <Link className="wd-btn" to={relicPath(region.id)}>佩戴{region.reward}</Link>
        <Link className="wd-btn" to={'/map/?realm='+region.id}>本境学习清单</Link>
        <button type="button" className="wd-btn" onClick={exit}>返回地图</button>
        <button type="button" className="wd-btn" onClick={()=>choose(next||'peak')}>
          {next?'前往'+byId(next).place:'查看问道峰'}<Icon name="arrow" size={17}/>
        </button>
      </div>
    </details>
    </>}
  </div>;
}

export default function Battle({region, progress, choose, exit, replay, requestedMove, advanceReview, continueTo}) {
  const {id, moves, place, spirit} = region;
  const {scores, stars, relics, next} = progress;
  const [round, move] = useState(()=>openingRound(region,scores[id],requestedMove,replay));
  const moveId = id+'.'+round;
  const [result, show] = useState(null);
  const [strike, hit] = useState(0);
  const [reset, reload] = useState(0);
  const missed = useRef(false);
  const feedback = useRef();
  const title = useRef();
  const solved = !!result?.ok;
  const remaining = moves.length-round-Number(solved);
  const Trial = trials[id];
  const ready = supports[id].filter(item=>relics.includes(item));
  const entered=useRef(false);

  useEffect(()=>{
    // Embedded encounters start at the room introduction. Only focus a
    // new move after the learner explicitly advances within this battle.
    if(continueTo&&!entered.current){entered.current=true;return;}
    title.current?.focus({preventScroll:true});
    title.current?.scrollIntoView({block:'nearest'});
  }, [round]);
  useEffect(()=>{
    if (result) {
      if (solved) feedback.current?.focus({preventScroll:true});
      feedback.current?.scrollIntoView({block:'nearest'});
    }
  }, [result, solved]);
  useEffect(()=>{
    // Another tab may have cleared this save between moves.
    if (scores[id] < round+Number(solved)) {
      missed.current = false;
      reload(n=>n+1);
      move(scores[id]);
      show(null);
    }
  }, [scores[id], round, solved]);
  function attempt(ok, message) {
    if (solved) return;
    recordAttempt('battle', moveId, !!ok);
    if (!ok) missed.current = true;
    const clean = !missed.current;
    const reward = ok ? defeat(id, round, clean) : null;
    show({ok, clean, message, ...reward});
    hit(n=>n+1);
  }
  function advance() {
    missed.current = false;
    show(null);
    move(round+1);
    advanceReview?.(round+2);
  }

  return <section className="wd-arena" aria-label={place+'挑战'}>
    <aside className="wd-opponent">
      <div className="wd-foe" key={strike} data-strike={result?(solved?'hit':'guard'):''}>
        <Guardian region={region}/>
        <div>
          <small>{place} · {region.skill}</small><h2>{spirit}</h2>
          <div className="wd-shield">
            {moves.map((name,i)=><i key={name} data-broken={i<moves.length-remaining} aria-hidden="true"/>)}
            <span>护盾 {remaining}/{moves.length}</span>
          </div>
        </div>
      </div>
      <ol>{moves.map((name,i)=><li key={name} aria-current={i===round?'step':undefined}>
        {i<moves.length-remaining?<Icon name="check" size={17}/>:numerals[i+1]} {name}{hasStar(stars[id],i)&&<span className="wd-star" role="img" aria-label="一击破招"> <Star/></span>}
      </li>)}</ol>
      {!!ready.length&&<small className="wd-equipped">可用法宝 · {ready.map(i=>byId(i).reward).join('、')}</small>}
    </aside>
    <div className="wd-ring">
      <header><h2 tabIndex={-1} ref={title}>第{numerals[round+1]}招 · {moves[round]}</h2>
        {!continueTo&&<button type="button" className="wd-exit" onClick={exit}><Icon name="map" size={16}/>返回地图</button>}
      </header>
      {!solved&&<Hints key={round} {...{region, round, ready}}/>}
      <div inert={solved || undefined}>
        <Trial key={round+'-'+reset} region={region} round={round} relics={relics} onAttempt={attempt} resetFeedback={()=>show(null)}/>
      </div>
      {result&&<div ref={feedback} className="wd-feedback" tabIndex={-1} role="status" data-ok={solved}>
        <b>{solved?(remaining?'击破一层护盾':'破阵成功'):'未破盾 · 再试一次'}</b>
        {result.clean&&<span className="wd-star"> <Star/> 一击破招</span>}
        <p>{result.message}</p>
        {solved&&(remaining===0 ?
          <Prize {...{region, result, next, choose, exit, progress, continueTo}}/> :
          <button type="button" className="wd-btn wd-primary wd-advance" onClick={advance}>
            下一招 · {moves[round+1]} <Icon name="arrow" size={17}/>
          </button>)}
        <MoveRecord moveId={moveId} embedded={!!continueTo}/>
      </div>}
    </div>
  </section>;
}
