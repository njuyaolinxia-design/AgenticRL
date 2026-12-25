import {boatPath,stops} from '../volume/route';
import Companion from '../story/Companion';
import {useCurriculum} from '../useCurriculum';
import {mainQuest} from '../mainQuest';
import {useLocation} from '@docusaurus/router';
import StudyResult from '../StudyResult';
import React, {useEffect, useRef, useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon, numerals} from '../common';
import {calculationIndex,drawTrial,readTrialValue,trialSize as size} from '../trialCases.js';
import {recordTrialAnswer} from '../learning.js';
import {useLearning} from '../useLearning';
import {finishTrial} from './progress.js';
import {byId, route} from './regions.js';
import {Guardian} from './Atlas';
import './Trial.css';

function Calculation({q,answer,choose}){
  const [invalid,setInvalid]=useState(false);
  const field=useRef();
  function submit(event){
    event.preventDefault();
    if(answer)return;
    const value=readTrialValue(field.current.value);
    if(value===null){
      setInvalid(true);
      field.current.focus();
      return;
    }
    choose(value);
  }
  return <form className="wt-calculation" onSubmit={submit}>
    <label className="wt-field">
      <span>我的答案</span>
      <input ref={field} className="wt-answer" type="text" inputMode="numeric" enterKeyHint="done"
        autoComplete="off" readOnly={!!answer} placeholder="填整数"
        aria-invalid={invalid} aria-describedby={invalid?'wt-prompt wt-error':'wt-prompt'}
        onChange={()=>setInvalid(false)}/>
      <span>{q.unit}</span>
    </label>
    <button type="submit" className="wd-btn wd-primary wt-submit" disabled={!!answer}>
      {answer?'已提交':'提交答案'} <Icon name={answer?'check':'arrow'} size={17}/>
    </button>
    {invalid&&<span className="wt-error" id="wt-error" role="alert">请填 0 或正整数，最多四位，不用写单位。</span>}
  </form>;
}

function Report({region, progress, bank, answers, result, retry, onSelect}) {
  const task=mainQuest(useCurriculum());
  const guided=new URLSearchParams(useLocation().search).get('mentor')===region.id;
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
          :<p>{awarded?'已获道印和境界保留。':'已获法宝保留。'}再考会复练错题，手算题换一组数。</p>}
      </div>
    </div>
    <StudyResult/>
    {passed&&<Link className="arl-link" to={boatPath(region.id)}>本境实操 · {stops.find(t=>t.id===region.id).title} →</Link>}
    <Companion stage="trial" activity={region.id} help={!passed}/>
    {passed&&count===route.length&&<p className="wt-master">八枚道印齐聚，已达大师境。试着独立完成一次 <Link to="/projects/verl/">verl 综合实战</Link>。</p>}
    {last.ok&&<div className="wt-explain"><b>第三问答对了 · {bank[last.index].unit
      ?last.choice+' '+bank[last.index].unit:bank[last.index].choices[last.choice]}</b><p>{bank[last.index].reason}</p></div>}
    {answers.map(({index,choice,ok},i)=>{
      if(ok)return null;
      const q=bank[index];
      return <div key={index} className="wt-miss">
        <b>第{numerals[i+1]}问 · {q.prompt}</b>
        {q.unit?<p>你填了 {choice} {q.unit}，正确答案是 {q.correct} {q.unit}。</p>:
          <p>你选了「{q.choices[choice]}」。应选「{q.choices[q.correct]}」。</p>}
        <p>{q.reason}</p>
        <Link className="arl-link" to={q.guide}>回看这道题的知识点 <Icon name="arrow" size={16}/></Link>
      </div>;
    })}
    {passed&&!guided&&<div className="wt-main">
      <Link className="wd-btn wd-primary wd-main-task" to={task.path}>{task.action} <Icon name="arrow" size={16}/></Link>
      <span>{task.title}</span>
    </div>}
    <div className="wd-actions">
      {!passed&&<button className="wd-btn wd-primary wt-retry" onClick={retry}>重新考核 <Icon name="refresh" size={17}/></button>}
      {passed&&target&&<button className="wd-btn wt-travel" onClick={()=>onSelect(target)}>
        前往{byId(target).place} <Icon name="arrow" size={17}/>
      </button>}
      <Link to="/progress/" className="wd-btn"><Icon name="book" size={17}/>修炼手记</Link>
      {passed&&<Link to="/growth/" className="wd-btn">查看角色成长</Link>}
      <Link to={'/map/?realm='+region.id} className="wd-btn">回看本境清单</Link>
    </div>
  </div>;
}

export default function Trial({region,progress,onExit,onSelect,focusQuestion}) {
  const previous=useLearning().trials[region.id+'.'+calculationIndex]?.variant;
  const [round, setRound] = useState(()=>drawTrial(region.id,{focus:focusQuestion,previous}));
  const {bank,deck,step,answers,result,variant} = round;
  const index = deck[step];
  const q = bank[index];
  const split=q.prompt.lastIndexOf('。')+1;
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
    recordTrialAnswer(region.id,index,ok,q.unit?variant:undefined);
    // Save on the final decision, even if the player leaves the report.
    const outcome = updated.length===size ?
      finishTrial(region.id,updated.filter(a=>a.ok).length) : null;
    setRound({...round,answers:updated,result:outcome});
  }
  function retry() {
    setRound(drawTrial(region.id,{previous:variant,missed:answers.filter(a=>!a.ok).map(a=>a.index)}));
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
            <span>答对 {answers.filter(a=>a.ok).length}/{size}</span>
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
        <div key={index} data-question={index} data-variant={q.unit?variant:undefined}>
          <p className="wt-rule"><b>{q.unit?'手算题':'单选题'}</b>{q.unit?'只填数字，不用写单位。':'点选一个答案即提交。'}{best===size?'重考保留道印。':'三题全对得道印。'}</p>
          <p className="wd-question" id="wt-prompt">{q.prompt.slice(0,split)}<strong>{q.prompt.slice(split)}</strong></p>
          {q.unit?<Calculation {...{q,answer,choose}}/>:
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
          </div>}
          {answer&&<div ref={feedback} className="wd-feedback" role="status" tabIndex={-1} data-ok={answer.ok}>
            <b>{answer.ok?'答对了 · 破招成功':q.unit?'未破招 · 正确答案是 '+q.correct+' '+q.unit:'未破招 · 应选 '+'ABC'[q.correct]}</b>
            <p>{q.reason}</p>
            <button type="button" className="wd-btn wd-primary wt-next" onClick={()=>setRound({...round,step:step+1})}>
              下一问 <Icon name="arrow" size={17}/>
            </button>
          </div>}
        </div>}
    </div>
  </section>;
}
