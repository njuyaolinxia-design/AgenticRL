import StudyResult from '../StudyResult';
import React, {useEffect, useRef, useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon, numerals} from '../common';
import {trialQuestions} from '../trialQuestions.js';
import {recordTrialAnswer} from '../learning.js';
import {finishTrial} from './progress.js';
import {byId, route} from './regions.js';
import {Guardian} from './Atlas';
import './Trial.css';

const size = 3;
function shuffle(indices) {
  for (let i=indices.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [indices[i],indices[j]] = [indices[j],indices[i]];
  }
  return indices;
}

// Keep source indices stable for the journal. A review link pins a question
// first. A retry always includes the last round's misses, in a fresh order.
function draw(bank, focus, missed=[]) {
  const pinned = Number.isInteger(focus) && bank[focus] ? [focus] : [];
  const pool = shuffle(bank.map((_,i)=>i).filter(i=>!pinned.includes(i)&&!missed.includes(i)));
  const deck = pinned.concat(shuffle(missed.concat(pool).slice(0,size-pinned.length)));
  return {deck, step:0, answers:[], result:null};
}

function Report({region, progress, bank, answers, result, retry, onSelect}) {
  const failed = answers.filter(a=>!a.ok);
  const count = progress.passed.length;
  const {first, previous, level, passed} = result;
  const rest = route.filter(id=>!progress.passed.includes(id)&&id!==region.id);
  const target = rest.find(id=>progress.scores[id]===byId(id).moves.length) || rest[0];
  const awarded = progress.passed.includes(region.id);
  const last = answers[answers.length-1];
  return <div className="wt-result" data-passed={passed}>
    <div className="wt-verdict" role="status">
      {passed&&<span className="wd-seal" aria-hidden="true">道印</span>}
      <div>
        <h3>{passed?(first?'突破成功 · '+region.place+'道印':'再战告捷 · 道印已收录'):'还差 '+failed.length+' 题，本轮未突破'}</h3>
        {passed?<p>{previous!==level?'晋入'+level+'境':'当前境界 · '+level}　道印 {count}/{route.length}</p>
          :<p>{awarded?'已获道印和境界保留。':'已获法宝保留。'}再考时会重遇错题。</p>}
      </div>
    </div>
    <StudyResult/>
    {passed&&count===route.length&&<p className="wt-master">八枚道印齐聚，已达大师境。试着独立完成一次 <Link to="/docs/advanced/capstone/">verl 综合实验</Link>。</p>}
    {last.ok&&<div className="wt-explain"><b>第三问 · 破招</b><p>{bank[last.index].reason}</p></div>}
    {answers.map(({index,choice,ok},i)=>{
      if(ok)return null;
      const q=bank[index];
      return <div key={index} className="wt-miss">
        <b>第{numerals[i+1]}问 · {q.prompt}</b>
        <p>你选了「{q.choices[choice]}」。应选「{q.choices[q.correct]}」。</p>
        <p>{q.reason}</p>
        <Link className="arl-link" to={q.guide}>回看这道题的知识点 <Icon name="arrow" size={16}/></Link>
      </div>;
    })}
    <div className="wd-actions">
      {!passed&&<button className="wd-btn wd-primary wt-retry" onClick={retry}>重新考核 <Icon name="refresh" size={17}/></button>}
      {passed&&target&&<button className="wd-btn wd-primary wt-travel" onClick={()=>onSelect(target)}>
        前往{byId(target).place} <Icon name="arrow" size={17}/>
      </button>}
      <Link to="/progress/" className="wd-btn"><Icon name="book" size={17}/>修炼手记</Link>
    </div>
  </div>;
}

export default function Trial({region,progress,onExit,onSelect,focusQuestion}) {
  const bank = trialQuestions[region.id];
  const [round, setRound] = useState(()=>draw(bank,focusQuestion));
  const {deck,step,answers,result} = round;
  const index = deck[step];
  const q = bank[index];
  const answer = answers[step];
  const arena = useRef();
  const heading = useRef();
  const feedback = useRef();
  const best = progress.trials[region.id].best;
  useEffect(()=>{
    const target = feedback.current || heading.current;
    target.focus({preventScroll:true});
    // A tall correction list can push the guardian out of view on a retry.
    if (feedback.current) target.scrollIntoView({block:'nearest'});
    else arena.current.scrollIntoView({block:'nearest'});
  },[round]);

  function choose(choice) {
    if (answer || result) return;
    const ok = choice===q.correct;
    const updated = answers.concat({index, choice, ok});
    recordTrialAnswer(region.id,index,ok);
    // Save on the final decision, even if the player leaves the report.
    const outcome = updated.length===size ?
      finishTrial(region.id,updated.filter(a=>a.ok).length) : null;
    setRound({...round,answers:updated,result:outcome});
  }
  function retry() {
    setRound(draw(bank,null,answers.filter(a=>!a.ok).map(a=>a.index)));
  }
  return <section ref={arena} className="wd-arena wd-trial" aria-label={region.place+'突破考核'}>
    <aside className="wd-opponent">
      <div className="wd-foe" key={answers.length} data-strike={answer?(answer.ok?'hit':'guard'):''}>
        <Guardian region={region}/>
        <div>
          <small>{region.place} · {region.skill}</small>
          <h2>{region.spirit}</h2>
          <div className="wt-marks">
            {deck.map((id,i)=><i key={id} aria-hidden="true" data-hit={answers[i]?.ok}>
              {answers[i]?<Icon name={answers[i].ok?'check':'close'} size={15}/>:numerals[i+1]}
            </i>)}
            <span>击破 {answers.filter(a=>a.ok).length}/{size}</span>
          </div>
        </div>
      </div>
      <div className="wt-best">{best===size?'本境道印已入手':progress.trials[region.id].attempts?'本境最佳 '+best+'/'+size:'首胜可得本境道印'}</div>
    </aside>
    <div className="wd-ring">
      <header>
        <h2 ref={heading} tabIndex={-1}>{result?'考核结果':'突破考核 · 第'+numerals[step+1]+'问'}</h2>
        <button type="button" className="wd-exit" onClick={onExit}><Icon name="map" size={15}/>返回地图</button>
      </header>
      {result?<Report {...{region,progress,bank,answers,result,retry,onSelect}}/>:
        <div data-question={index}>
          <p className="wt-rule">三问全对{best===size?'即过关，重考保留道印。':'得道印，每题只选一次。'}</p>
          <p className="wd-question" id="wt-prompt">{q.prompt}</p>
          <div className="wt-options" role="group" aria-labelledby="wt-prompt">
            {q.choices.map((text,i)=>{
              const selected=answer?.choice===i;
              return <button type="button" key={i} disabled={!!answer} onClick={()=>choose(i)}
                aria-pressed={selected} data-ok={answer&&(selected||q.correct===i)?q.correct===i:undefined}>
                <b>{'ABC'[i]}</b>
                <span>{text}</span>
                {answer&&(selected||q.correct===i)&&<Icon name={q.correct===i?'check':'close'} size={18}/>}
              </button>;
            })}
          </div>
          {answer&&<div ref={feedback} className="wd-feedback" role="status" tabIndex={-1} data-ok={answer.ok}>
            <b>{answer.ok?'破招成功':'未破招 · 应选 '+'ABC'[q.correct]}</b>
            <p>{q.reason}</p>
            <button type="button" className="wd-btn wd-primary wt-next" onClick={()=>setRound({...round,step:step+1})}>
              下一问 <Icon name="arrow" size={17}/>
            </button>
          </div>}
        </div>}
    </div>
  </section>;
}
