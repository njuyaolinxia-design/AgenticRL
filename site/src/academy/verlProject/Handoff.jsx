import React,{useRef,useState} from 'react';
import {revision} from './sourceTrail';
import {assessHandoff,baseRun,decision,excerpt,handoffText,permalink,previousHandoff,proposal,rules,runFor,traces} from './handoff.js';
import './Handoff.css';

function Evidence(){
  return <div className="vh-evidence">
    <div>
      <b>教学日志 · 31 + 26</b>
      <p>三个请求都只调用一次工具，都收到了 57。每次生成和工具回信共用 128 格预算，每格容纳一个词元。下面是拼入回信后的记录。</p>
      <ul>{traces.map(([id,count,state,answer])=>
        <li key={id}><b>{id} · {count} 格</b><span>{state}，{answer==='未交卷'?answer:'答 '+answer}</span></li>)}</ul>
    </div>
    <div>
      <a href={permalink}>verl {revision.slice(0,7)} · 查看第 398–431 行 ↗</a>
      <pre><code>{excerpt.map(([n,line])=>n+'  '+line).join('\n')}</code></pre>
      <small>源码节选，省略中间行。len(response_mask) 是合并后占用的格数，response_length 是上限。TERMINATED 表示结束，GENERATING 表示继续生成。</small>
    </div>
  </div>;
}

const invalid=(id,error)=>error?{'aria-invalid':true,'aria-describedby':'vh-error-'+id}:{};
function ErrorNote({id,error}){
  return error?<div className="vh-error" id={'vh-error-'+id}>待修订 · {error}</div>:null;
}
function Pick({field,value,change,error}){
  const {id,title,question,choices}=field;
  return <fieldset data-field={id}>
    <legend><span>{title}</span>{question}</legend>
    <div className="vh-options">
      {choices.map(([key,text])=><label key={key} data-picked={value===key}>
        <input type="radio" name={id} value={key} checked={value===key}
          {...invalid(id,error)} onChange={()=>change(id,key)}/>
        {text}
      </label>)}
    </div>
    <ErrorNote id={id} error={error}/>
  </fieldset>;
}

function Retest({run}){
  return <div className="vh-retest">
    <b>复测档案 · 教学数据</b>
    <p>值班同伴已经试过三项改动，供你选择时对照。计时从发题到整批结束，按最终答案判分。</p>
    <div aria-live="polite" aria-atomic="true" className="vh-runs">
      {[baseRun,run].map(row=>row?<div key={row.title}>
        <b>{row.title}</b>
        <span>三轮各用 {row.times.join(' / ')} 秒</span>
        <span>每轮提前终止 {row.stops} 次，答对 {row.correct} 次</span>
      </div>:<div key="empty">选定一项改动后，这里会显示它的复测结果。</div>)}
    </div>
    <p><b>验收约定</b>　{rules}</p>
  </div>;
}

function Receipt({report,children}){
  return <div className="vp-row vh-receipt">
    {children}
    {report&&<a className="arl-link vh-download" download="verl-V128-交接单.md"
      href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(report)}>下载我的中文交接单 · Markdown ↓</a>}
  </div>;
}

export default function Handoff({plan,record,onSubmit,children}){
  const form=useRef(null);
  const [draft,setDraft]=useState({});
  const [review,setReview]=useState(null);
  const errors=review?.errors||{};
  const patch=runFor(draft.patch);
  const report=review?.ok?handoffText(draft,plan):'';
  const fresh=!review&&!Object.keys(draft).length;
  function change(id,value){
    const next={...draft,[id]:value};
    const left={...errors};
    delete left[id];
    if(id==='patch'){
      delete next.median;
      delete next.decision;
      delete left.median;
      delete left.decision;
    }
    setDraft(next);
    setReview(Object.keys(left).length?{errors:left,editing:true}:null);
  }
  function submit(event){
    event.preventDefault();
    if(!plan.complete||review?.ok)return;
    const result=assessHandoff(draft);
    setReview(result);
    if(result.ok)onSubmit(true,{message:result.message,patch:draft.patch});
    else if(!result.incomplete)onSubmit(false,{message:result.message});
    if(!result.ok)requestAnimationFrame(()=>{
      const first=form.current?.querySelector('[aria-invalid=true]');
      const group=first?.closest('fieldset');
      const el=group?.querySelector(':checked')||first;
      el?.focus({preventScroll:true});
      (group||el)?.scrollIntoView({block:'center'});
    });
  }
  return <div className="vh-task">
    <h3>工单 V-128 · 工具算对了，为什么没交卷？</h3>
    <p>加法助手最近开始把计算过程也写进工具回信。有些请求迟迟拿不到最终答案。请独立组装一份修复提案，交给下一班同事审阅。</p>
    {record&&fresh&&<>
      <p className="vp-hint">上次{record.last?'通过':'待修订'} · {record.last?record.proof:record.message}</p>
      {record.last&&<Receipt report={previousHandoff(record,plan)}>{children}</Receipt>}
    </>}
    <Evidence/>
    <form ref={form} className="vh-form" onSubmit={submit} noValidate>
      {proposal.map(field=><Pick key={field.id} field={field} value={draft[field.id]}
        change={change} error={errors[field.id]}/>)}
      <Retest run={patch}/>
      <label className="vh-number">
        <span>{patch?.title||'改动后'}的中位耗时（秒）</span>
        <input type="text" inputMode="decimal" name="median" autoComplete="off"
          maxLength={12} value={draft.median??''} {...invalid('median',errors.median)}
          onChange={e=>change('median',e.target.value)}/>
        <ErrorNote id="median" error={errors.median}/>
      </label>
      <Pick field={decision} value={draft.decision} change={change} error={errors.decision}/>
      <div className="vp-row">
        <button className="arl-btn vh-submit" type="submit" disabled={!!review?.ok}>
          {review?.ok?'提案已通过':'提交修复提案'}</button>
        <small>仅在本机评审。换改动后，请重新填写耗时和发布决定。</small>
      </div>
      <div role="status" aria-live="polite">
        {review&&!review.editing&&<div className="vp-message" data-failed={!review.ok}>
          <b>{review.ok?'交接单已备好':review.incomplete?'未计入提交':'有 '+Object.keys(errors).length+' 项需要修订'}</b>
          {review.message}
        </div>}
      </div>
      {report&&<Receipt report={report}>{children}</Receipt>}
    </form>
  </div>;
}
