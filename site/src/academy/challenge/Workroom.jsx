import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon,pad} from '../common';
import {recordAttempt} from '../learning';
import {commissions} from '../growth/route';
import StudyResult from '../StudyResult';
import {shuffled,baseline,differs,settings,probe,missing,grade,freshRound,experiment,currentRun,handoff,loadRound,storeRound} from './assessment.js';

const steps=['找证据','做对照','交方案'];

function Choices({field,title,options,value,choose,seed}){
  return <fieldset className="ic-options" data-question={field}>
    <legend>{title}</legend>
    {shuffled(options,seed).map(([id,text])=><button type="button" key={id} data-choice={id}
      aria-pressed={value===id} onClick={()=>choose({[field]:id})}><i aria-hidden="true"/><span>{text}</span></button>)}
  </fieldset>;
}
function Notes({label,value,change,example,limit}){
  return <label className="ic-notes">{label}
    <textarea rows={3} placeholder={example} maxLength={limit} value={value}
      onChange={e=>change(e.target.value)}/>
    <small>文字只用于自己复盘，系统检查是否填写，不评价内容。请勿填写敏感信息。</small>
  </label>;
}
function Evidence({t,d,edit}){
  const [notice,warn]=useState('');
  const toggle=id=>{
    const was=d.pins.includes(id);
    if(!was&&d.pins.length===2){warn('已选两条，请先取消其中一条。');return;}
    warn('');
    edit({pins:was?d.pins.filter(k=>k!==id):[...d.pins,id]});
  };
  return <>
    <div className="ic-row"><h3>查阅现场材料</h3><b className="ic-count" role="status">已选 {d.pins.length} / 2</b></div>
    <p>点开标题查看材料。选出最能解释故障的两份，把它们附到交接单。</p>
    {t.number===1&&<p className="ic-tip">第一次值班，先找能对比两份回答的日志。再找程序在哪一行决定给几分。运行记录说的是现象，源码能帮你解释原因。</p>}
    <div className="ic-files">
      {shuffled(t.evidence,d.seed+1).map((e,i)=>{
        const pinned=d.pins.includes(e.id);
        return <details key={e.id} data-file={e.id} data-pinned={pinned} open={pinned||(!i&&!d.pins.length&&t.number===1)}>
          <summary><span>{e.kind}</span><b>{e.label}</b>{pinned&&<Icon name="check" size={18}/>}<Icon name="chevron" size={16}/></summary>
          <pre>{e.body}</pre>
          <div className="ic-row">
            <button type="button" data-pin={e.id} className="ic-secondary" aria-pressed={pinned} onClick={()=>toggle(e.id)}>
              <Icon name={pinned?'check':'seal'} size={17}/>{pinned?'已选 · 取消':'选作证据'}</button>
            {e.url&&<a href={e.url} rel="noreferrer" target="_blank">核对原文 <Icon name="external" size={15}/></a>}
          </div>
          {notice&&!pinned&&<p role="alert" className="ic-error">{notice}</p>}
        </details>;
      })}
    </div>
    <Notes label={t.number>=3?'先写下你的假设 · 至少 6 个字':'你的初步判断 · 选填'}
      value={d.prediction} limit={220} change={prediction=>edit({prediction})} example="我怀疑……因为记录里出现了……"/>
  </>;
}

function Comparison({t,d}){
  const base=t.run(baseline(t)),latest=d.runs.at(-1);
  const result=latest&&t.run(latest);
  return <>
    <div className="ic-compare" role="table" aria-label="原配置与最近一次运行">
      <div role="row"><span role="columnheader">指标</span><span role="columnheader">原配置</span><span role="columnheader">最近运行</span></div>
      {base.metrics.map(([key,value],i)=><div role="row" key={key}>
        <span role="rowheader">{key}</span><span role="cell">{value}</span>
        <strong role="cell">{result?result.metrics[i][1]:'待运行'}</strong>
      </div>)}
    </div>
    <details><summary>查看原配置输出</summary><pre>{base.trace}</pre></details>
    {result&&<div className="ic-run">
      <b>最近一次输出</b><pre>{result.trace}</pre>
      <details><summary>实验记录 · 本轮最近 {d.runs.length} 次</summary>
        {d.runs.slice().reverse().map((x,i)=><div key={i}><p>{settings(t,x).join('，')}</p>
          <p>{t.run(x).metrics.map(([key,value])=>key+' '+value).join('，')}</p></div>)}
      </details>
    </div>}
  </>;
}

function Lab({t,d,edit}){
  const same=currentRun(t,d);
  const changed=differs(t,d.config);
  const choice=<Choices field="cause" title="哪种解释最符合现有证据？" options={t.causes}
    value={d.cause} choose={edit} seed={d.seed+2}/>;
  return <>
    <h3>设计单变量实验</h3>
    <p>{t.lab}</p>
    {t.number===1&&<p className="ic-tip">原配置是出故障时的设置。只改一个条件，再用同一把尺子量结果。若同时换了输入和算法，你就不知道哪项改动起了作用。</p>}
    {t.number<3&&choice}
    <div className="ic-lab">
      <div className="ic-row"><b>教学推演 · 不启动显卡</b>
        <button type="button" className="ic-text" onClick={()=>edit({config:baseline(t)})}>恢复原配置</button></div>
      {t.controls.map(([key,label,opts])=><label key={key}>{label}<small>原配置　{opts[0][1]}</small>
        <select name={key} value={d.config[key]} onChange={e=>edit({config:{...d.config,[key]:e.target.value}})}>
          {opts.map(([id,name])=><option value={id} key={id}>{name}</option>)}
        </select>
      </label>)}
      <div className="ic-row">
        <button type="button" data-op="run" className="ic-primary" onClick={()=>edit(experiment(d))}>运行对照实验 <Icon name="experiment" size={17}/></button>
        <small role="status">{same?'本配置已运行':d.runs.length?'配置已更改，请重新运行':'相对原配置改了 '+changed.length+' 项'}</small>
      </div>
      <Comparison t={t} d={d}/>
    </div>
    {t.number>=3&&same&&choice}
  </>;
}

function Proposal({t,d,edit}){
  const q=probe(t.id,d.seed);
  return <>
    <h3>提交给下一班的修复方案</h3>
    <p>只在本机验收。不会改动线上系统，也不会向 GitHub 发帖。</p>
    <details className="ic-proof"><summary>回看证据、判断和实验结果</summary>
      {d.pins.map(id=>{const e=t.evidence.find(e=>e.id===id);return <pre key={id}>{e.label+'\n'+e.body}</pre>;})}
      {d.prediction&&<p>{d.prediction}</p>}
      <p>{t.causes.find(r=>r[0]===d.cause)?.[1]}</p><p>{settings(t,d.config).join('，')}</p>
      <Comparison t={t} d={d}/>
    </details>
    <Choices field="fix" title="你会交付哪项改动？" options={t.fixes} value={d.fix} choose={edit} seed={d.seed+13}/>
    <Choices field="check" title="如何验证，又在什么时候撤回？" options={t.checks} value={d.check} choose={edit} seed={d.seed+24}/>
    <label className="ic-probe"><b>换数复测</b><span>{q.question}</span>
      <span><input type="text" inputMode="numeric" name="probe" autoComplete="off" placeholder="填写整数" maxLength={5}
        value={d.answer} onChange={e=>edit({answer:e.target.value})}/>{q.unit}</span>
    </label>
    <Notes label={t.number===4?'交接说明 · 至少 10 个字':'交接说明 · 选填'} value={d.summary} limit={320}
      change={summary=>edit({summary})} example="我改了什么？改前和改后相差多少？出现什么迹象就要撤回？"/>
  </>;
}

function Closed({t,d,plan,restart,justPassed}){
  const unlock=commissions.find(job=>job.ticket===t.id);
  const {solo}=grade(t,d);
  return <section className="ic-close" data-solo={solo}>
    <div className="arl-kicker"><Icon name="seal"/>本轮{solo?'独立通过':'验收通过'}</div>
    <h3>{t.label} · 结案复盘</h3>
    {!justPassed&&<p className="ic-muted">到期复习时，可以先换数再挑战，做完再看解析。</p>}
    <details open={justPassed}>
      <summary>查看诊断、复测答案和交接备注</summary>
    {d.prediction&&<p className="ic-tip">你的初判　{d.prediction}</p>}
    <p>{t.debrief}</p>
    {d.summary&&<p className="ic-tip">你的交接说明　{d.summary}</p>}
    <p>换数复测　{probe(t.id,d.seed).question} <b>{d.answer} {probe(t.id,d.seed).unit}</b></p>
    </details>
    <StudyResult item={'challenge.'+t.id}/>
    <div className="ic-row">
      <a className="ic-primary" download={'incident-'+t.id+'.md'} href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(handoff(t,d))}>
        <Icon name="book" size={17}/> 下载交接单</a>
      {plan.next?<Link className="ic-secondary" data-op="next" to={plan.next.path+'#board'}>{plan.next.retry?'订正':'下一案'} · {plan.next.label} <Icon name="arrow" size={16}/></Link>:
        <a href="#review">四案已结 · 回看记录 →</a>}
    </div>
    {unlock&&<Link className="arl-link" to={unlock.path}>可接取实战委托 · {unlock.title} →</Link>}
    <p className="ic-muted">本轮已用 {d.hints} 条提示，订正 {d.misses} 次。换题会清空本轮草稿与交接单，保留成绩。请先下载需要的记录。</p>
    <button className="ic-secondary" type="button" data-op="new" onClick={restart}>换数再挑战</button>
  </section>;
}

export default function Workroom({t,plan,temporary}){
  const [state,set]=useState(null);
  const [error,show]=useState(null);
  const [blocked,block]=useState(false);
  const [confirm,ask]=useState(false);
  const [justPassed,mark]=useState(false);
  const top=useRef(null),bottom=useRef(null);
  const d=state||freshRound(t);
  useEffect(()=>{set(loadRound(t));},[t.id]);
  function save(data){
    set(data);
    if(!storeRound(t,data))block(true);
  }
  function edit(patch){
    show(null);
    save({...d,...patch});
  }
  function focus(ref){
    requestAnimationFrame(()=>{
      ref.current?.focus({preventScroll:true});
      ref.current?.scrollIntoView({block:ref===top?'start':'nearest'});
    });
  }
  function go(page){
    const reason=page>d.page&&missing(t,d,page-1);
    if(reason){
      show({incomplete:true,message:reason});
      focus(bottom);
      return;
    }
    edit({page});
    focus(top);
  }
  function restart(){
    save(freshRound(t,(d.seed+1)%100000));
    show(null);ask(false);focus(top);
  }
  function submit(){
    const result=grade(t,d);
    if(result.incomplete){show(result);focus(bottom);return;}
    recordAttempt('case',t.id,result.ok,{...result,hints:d.hints});
    if(result.ok){
      mark(true);
      save({...d,passed:true});
      show(null);
      focus(top);
    }else{
      save({...d,misses:d.misses+1});
      show(result);focus(bottom);
    }
  }
  const Page=[Evidence,Lab,Proposal][d.page];
  return <article className="ic-work" data-id={t.id} id="board">
    <div className="arl-kicker">工单 {pad(t.number)}<em/>{t.mode}</div>
    <h2>{t.title}</h2>
    <p>{t.brief}</p>
    <details className="ic-source"><summary>材料来源与实验边界 · {t.source.split(' · ')[0]}</summary>
      <p>{t.scope}</p>
      <a href={t.url} target="_blank" rel="noreferrer">{t.source} <Icon name="external" size={15}/></a>
      <small>原帖可能含解法，建议先自行排查。</small>
    </details>
    {(blocked||temporary)&&<p role="alert" className="ic-error">浏览器存储不可用。请在离开前下载交接单，刷新可能丢失进度。</p>}
    <div className="ic-desk" tabIndex={-1} ref={top} data-page={d.page}>
      {d.passed?<Closed {...{t,d,plan,restart,justPassed}}/>:<>
        <div className="ic-steps" aria-label="当前工单步骤">{steps.map((label,i)=>
          <button type="button" key={label} data-tab={i} disabled={i>d.page} aria-current={d.page===i?'step':undefined}
            onClick={()=>go(i)}><span>{i+1}</span>{label}</button>)}</div>
        <div className="ic-tools">
          <span>{!d.misses&&!d.hints?'无提示一次过，记为独立':'提示 '+d.hints+' 条 · 订正 '+d.misses+' 次'}</span>
          <button type="button" data-op="hint" className="ic-text" disabled={d.hints>=t.hints.length}
            onClick={()=>save({...d,hints:d.hints+1})}>{d.hints?'再看一条':'求助'} · {d.hints}/{t.hints.length}</button>
        </div>
        {!!d.hints&&<ol className="ic-tip" aria-live="polite">{t.hints.slice(0,d.hints).map(h=><li key={h}>{h}</li>)}</ol>}
        <Page {...{t,d,edit}}/>
        {error&&<div role="alert" tabIndex={-1} ref={bottom} className="ic-error" data-graded={!error.incomplete}>
          <b>{error.incomplete?'还未提交':'还没有通过'}</b>　{error.message}
          {!error.incomplete&&<button type="button" className="ic-secondary" data-op="correct" onClick={()=>go(error.page)}>回到「{steps[error.page]}」订正</button>}
        </div>}
        <div className="ic-row ic-actions">
          {d.page>0&&<button type="button" className="ic-text" onClick={()=>go(d.page-1)}>← 上一步</button>}
          <button type="button" className="ic-primary" data-op="advance" disabled={!state||error?.incomplete===false}
            onClick={()=>d.page===2?submit():go(d.page+1)}>{d.page===2?'提交修复方案':steps[d.page+1]} <Icon name="arrow" size={16}/></button>
        </div>
        <div className="ic-row ic-reset">
          <small>{blocked||temporary?'仅本次会话':'操作自动保存在本浏览器'}</small>
          <button type="button" data-op="reset" className="ic-text" onClick={()=>ask(!confirm)}>重新接单</button>
        </div>
        {confirm&&<div className="ic-tip">清除本案草稿，换一组复测数字？已有成绩和订正记录都会保留。
          <div className="ic-row"><button className="ic-text" type="button" onClick={()=>ask(false)}>保留草稿</button>
            <button type="button" className="ic-secondary" onClick={restart}>换数重做</button></div>
        </div>}
      </>}
    </div>
  </article>;
}
