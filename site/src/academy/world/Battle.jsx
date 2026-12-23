import React, {useState, useEffect, useRef} from 'react';
import {Icon, numerals} from '../common';
import {byId, clues, forecast, evaluate} from './regions.js';
import {defeat} from './progress.js';
import {Guardian, Seal} from './Atlas';
import Ferry from './Ferry.jsx';
import Mill from './Mill.jsx';
import Tower from './Tower.jsx';

// A seal reveals a second clue in a different region. The ordinary hint
// stays available on every round even when visiting out of order.
const assists = {
  kiln: ['tower','按页复核','给每条请求单独开账。128 页正好用完，多 1 个词元也得另开一页。'],
  gate: ['kiln','核对副本','装入显存只代表加载完成。把甲、乙各自就绪的时刻和本批要求放在一起看。'],
  lake: ['gate','查验判分','先查真实回执。超时没有交回任何成绩，不能把它当成已判的 0 分。'],
  bamboo: ['lake','辨认缺失','缺少回信与操作失败是两回事。把本地工作区和外部账簿分开检查。'],
  peak: ['mill','核算吞吐','新版进入训练的只有 120 − 48 = 72 份。比较有效吞吐前，先对齐两边的统计口径。'],
  ferry: ['peak','追查凭据','从每一步找三种凭据。环境先报水情，掌舵者发出指令，奖励由评分规则决定。'],
};
function ShortTrial({region, round, onAttempt, resetFeedback}) {
  const task = region.fights[round];
  const [value, change] = useState(task.initial);
  function answer(n) {
    const result = evaluate(task, n);
    onAttempt(result.ok, result.feedback);
  }
  const gauge = task.sim && forecast(task, value);
  return <div className="wd-short">
    <p className="wd-question">{task.q}</p>
    {gauge ? <>
      <div className="wd-cache" data-over={gauge[2]>1}>
        <label>同时放入 <b>{value}{task.unit}</b>
          <input type="range" aria-label="同时放入的请求数" min={task.min} max={task.max} value={value}
            onChange={e=>{change(Number(e.target.value)); resetFeedback();}}/>
        </label>
        <div><i style={{width:Math.min(1,gauge[2])*100+'%'}}/></div>
        <output>{gauge[0]} · {gauge[1]}</output>
      </div>
      <button type="button" className="wd-btn wd-primary" onClick={()=>answer(value)}>{task.button}</button>
    </> : <div className="wd-options">
      {task.options.map((option,i)=><button type="button" className="wd-btn" key={i} onClick={()=>answer(i)}>
        <b>{'甲乙丙'[i]}</b>{option}
      </button>)}
    </div>}
  </div>;
}

const trials = {ferry:Ferry, mill:Mill, tower:Tower};

function Hints({region, round, relics}) {
  const aid = assists[region.id];
  return <div className="wd-hints">
    <details><summary>看提示</summary><p>{clues[region.id][round]}</p></details>
    {aid && relics.includes(aid[0]) &&
      <details><summary>{byId(aid[0]).reward} · {aid[1]}</summary><p>{aid[2]}</p></details>}
  </div>;
}

function Prize({region, result, next, choose, exit}) {
  return <div className="wd-prize">
    <div><Seal region={region}/>
      <div><h3>{result.repeat?'再战告捷 · ': '获得法宝 · '}{region.reward}</h3>
        {result.level&&<strong>境界提升 · {result.level}</strong>}</div>
    </div>
    <p><b>法宝用法</b>　{region.power}</p>
    <p>{region.tool}</p>
    {!next&&<p>八印齐聚，山河尽览！去问道峰的随行课，用一次可复验的工程实验检验所学。</p>}
    <div className="wd-actions">
      <button type="button" className="wd-btn" onClick={exit}>返回地图</button>
      <button type="button" className="wd-btn wd-primary" onClick={()=>choose(next||'peak')}>
        {next?'前往'+byId(next).place:'查看问道峰'}<Icon name="arrow" size={17}/>
      </button>
    </div>
  </div>;
}

export default function Battle({region, progress, choose, exit}) {
  const {id, moves, place, spirit} = region;
  const {scores, relics, next} = progress;
  const [round, move] = useState(()=>relics.includes(id)?0:scores[id]);
  const [result, show] = useState(null);
  const [strike, hit] = useState(0);
  const feedback = useRef();
  const title = useRef();
  const solved = !!result?.ok;
  const remaining = moves.length-round-Number(solved);
  const Trial = trials[id] || ShortTrial;

  useEffect(()=>{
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
      move(scores[id]);
      show(null);
    }
  }, [scores[id], round, solved]);
  function attempt(ok, message) {
    if (solved) return;
    const reward = ok ? defeat(id, round) : null;
    show({ok, message, ...reward});
    hit(n=>n+1);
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
        {i<moves.length-remaining?<Icon name="check" size={17}/>:numerals[i+1]} {name}
      </li>)}</ol>
    </aside>
    <div className="wd-ring">
      <header><h2 tabIndex={-1} ref={title}>第{numerals[round+1]}招 · {moves[round]}</h2>
        <button type="button" className="wd-exit" onClick={exit}><Icon name="map" size={16}/>返回地图</button>
      </header>
      <div inert={solved || undefined}>
        <Trial key={round} region={region} round={round} relics={relics} onAttempt={attempt} resetFeedback={()=>show(null)}/>
      </div>
      {result&&<div ref={feedback} className="wd-feedback" tabIndex={-1} role="status" data-ok={solved}>
        <b>{solved?(remaining?'击破一层护盾':'破阵成功'):'未破盾 · 再试一次'}</b>
        <p>{result.message}</p>
        {solved&&(remaining===0 ?
          <Prize {...{region, result, next, choose, exit}}/> :
          <button type="button" className="wd-btn wd-primary wd-advance" onClick={()=>{show(null);move(round+1);}}>
            下一招 · {moves[round+1]} <Icon name="arrow" size={17}/>
          </button>)}
      </div>}
      {!solved&&<Hints key={round} {...{region, round, relics}}/>}
    </div>
  </section>;
}
