import React,{useRef,useState} from 'react';
import {useProjectCoach} from './ProjectCoach';
import {sourceGuide} from './sourceGuide';
import {trail,sourceURL,revision,inspectTrace} from './sourceTrail.js';
import './SourceTrail.css';

function Reference({file,from,to,children}){
  return <a href={sourceURL(file,from,to)} target="_blank" rel="noreferrer">
    {children} ↗<span className="sr-only">（新窗口打开）</span>
  </a>;
}

export default function SourceTrail({passed,onSubmit}){
  const [picks,setPicks]=useState([]);
  const [index,setIndex]=useState(0);
  const [count,setCount]=useState('');
  const [result,show]=useState(null);
  const {coach,submit}=useProjectCoach('source',{index,picks,count,result},sourceGuide,onSubmit);
  const pane=useRef(null);
  const stop=trail[index];
  const selected=stop.lines.find(row=>row[0]===picks[index]);
  const complete=trail.every((_,i)=>picks[i]!=null);
  const last=index===trail.length-1;
  const [file,from,to,label]=stop.link;
  function move(i){
    setIndex(i);
    requestAnimationFrame(()=>{
      const el=pane.current;
      if(!el)return;
      el.focus({preventScroll:true});
      if(el.getBoundingClientRect().top<80)el.scrollIntoView({block:'start'});
    });
  }
  function pick(line){
    const next=[...picks];
    next[index]=line;
    setPicks(next);
    show(null);
  }
  function check(){
    if(!complete||!count.trim()||result)return;
    const verdict=inspectTrace(picks,count);
    show(verdict);
    if(!verdict.ok&&verdict.broken<trail.length)move(verdict.broken);
    submit(verdict.ok,verdict.message);
  }
  function reset(){
    setPicks([]);setCount('');show(null);move(0);
  }
  return <div className="vst-trail">
    <p>把这道题交给模型，要求它调用一次 <code>add_pair</code> 算出 17 + 51，再写下最终答案。我们沿着五个关键位置，看看题目怎么变成训练数据。</p>
    <p className="vst-tip">给每处选一行想让程序暂停检查的代码，这叫设断点。点行号或代码就有白话解释。这里摘录了 verl {revision.slice(0,7)} 的原行，跳号处已省略。网页只做走读练习。</p>
    <div className="vst-pane" ref={pane} tabIndex={-1}>
      {coach}
      <nav className="vst-stops" aria-label="查看五个源码断点">
        {trail.map((item,i)=><button type="button" key={item.label} aria-pressed={i===index}
          data-aim={'stop-'+i} data-error={result?.broken===i} onClick={()=>move(i)}>
          <b>{item.label}</b><small>{picks[i]?'行 '+picks[i]:'待选'}</small>
        </button>)}
      </nav>
      <h4>{index+1} / {trail.length}　{stop.question}</h4>
      <p>{stop.intro}</p>
      <div className="vst-editor">
        <div className="vst-file">
          <Reference file={stop.file} from={stop.lines[0][0]} to={stop.lines.at(-1)[0]}>{stop.file.split('/').at(-1)}</Reference>
          <span>{stop.fn}</span>
        </div>
        <div role="group" aria-label={stop.question}>
          {stop.lines.map(([line,code])=><button key={line} type="button" className="vst-line"
            data-line={line} aria-pressed={selected?.[0]===line} onClick={()=>pick(line)}>
            <span>{line}</span><code>{code}</code>
          </button>)}
        </div>
      </div>
      <div className="vst-explain" aria-live="polite">
        {selected?<><strong>第 {selected[0]} 行</strong>　{selected[2]}</>:'点一行代码，看看这一步实际做了什么。'}
        {result?.broken===index&&<div className="vst-warn">这一处还没对上。换一行，再提交整条路线。</div>}
      </div>
      {selected&&<div className="vst-bridge">
        {stop.bridge} <Reference file={file} from={from} to={to}>{label}</Reference>
      </div>}
      {!last&&!complete&&<button type="button" className="arl-btn vst-next" disabled={!selected} onClick={()=>move(index+1)}>
        下一处 · {trail[index+1].label} →
      </button>}
      {last&&!complete&&<button type="button" className="arl-link" onClick={()=>move(trail.findIndex((_,i)=>!picks[i]))}>补上还没选的断点 →</button>}
      {complete&&<div className="vst-check">
        <label>每批 8 道题，每题尝试 2 次。第一批预计有多少条尝试？
          <input className="vst-count" type="text" inputMode="numeric" autoComplete="off" value={count}
            maxLength={5} disabled={result?.ok} onChange={e=>{setCount(e.target.value);show(null);}}/>
        </label>
        <div role="status">{result?.broken===trail.length&&<p className="vst-warn">{result.message}</p>}</div>
        {result?.ok?<div className="vst-done" role="status"><b>五个断点都找对了。</b>{result.message}</div>:
          <button type="button" className="arl-btn vst-submit" onClick={check} disabled={!count.trim()||!!result}>
            {passed?'复验五个断点':'验收五个断点'}
          </button>}
        <button type="button" className="arl-link vst-reset" onClick={reset}>重新走读</button>
      </div>}
    </div>
  </div>;
}
