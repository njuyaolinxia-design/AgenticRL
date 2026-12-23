import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {recordEvidence} from '../academy/learning';
import {useLearning} from '../academy/useLearning';
import {checkField,fields,newBatch,receiptLabel,roster} from './receiptModel.mjs';
import './ReceiptChallenge.css';

function Log({items,start=1,label}){
  return <div className="rc-log" aria-label={label} role="list">
    {items.map(({id,value},i)=><div key={start+i} role="listitem">
      <small><span className="sr-only">第</span>{String(start+i).padStart(2,'0')}<span className="sr-only">条</span></small>
      <b>{id}</b><span>{receiptLabel(value)}</span>
    </div>)}
  </div>;
}
const ids=items=>items.join('、');

export default function ReceiptChallenge(){
  useBrokenLinks().collectAnchor('receipts');
  const {evidence,temporary}=useLearning();
  // Identical server and hydration samples. Deal a new log on each visit.
  const [batch,deal]=useState(()=>newBatch(()=>0.43));
  const [step,advance]=useState(0);
  const [values,fill]=useState({});
  const [error,setError]=useState(null);
  const title=useRef(null);
  useEffect(()=>{
    deal(newBatch());
    // A direct fragment link can arrive before a client-rendered doc mounts.
    const frame=requestAnimationFrame(()=>{
      if(window.location.hash==='#receipts' && !window.scrollY)
        document.getElementById('receipts')?.scrollIntoView({block:'start'});
    });
    return ()=>cancelAnimationFrame(frame);
  },[]);
  const {rows,extra,before,after}=batch;
  const active=step?rows.concat(extra):rows;
  function changeStep(next){
    fill({});setError(null);advance(next);
    requestAnimationFrame(()=>{
      title.current?.focus({preventScroll:true});
      title.current?.scrollIntoView({block:'start'});
    });
  }
  function submit(e){
    e.preventDefault();
    const form=e.currentTarget;
    for (const [name] of fields[step]){
      const message=checkField(name,values[name],step?after:before,active);
      if(message){
        setError({name,message});
        form.elements.namedItem(name).focus();
        return;
      }
    }
    if (step===1) recordEvidence('receipts');
    changeStep(step+1);
  }
  return <section id="receipts" className="receipt-challenge" aria-label="回执排障" data-stage={step}>
    <div className="rc-top" ref={title} tabIndex={-1}>
      <strong>{['第一步 · 查原始记录','第二步 · 接收迟到结果','两步核对通过'][step]}</strong>
      {evidence?.receipts && step<2 && <small>曾通过 · 再练一组</small>}
    </div>
    <p>同一道题应交 8 份，编号 <b>{roster.join(' ')}</b>。收到的每条消息叫回执。左侧数字是收件顺序，字母是答卷编号。</p>
    <details className="recall"><summary>第一次读回执？看一个小例子</summary>
      <div>假设只要收两份作业。第一份的 0 分发来两次，第二份只报超时。虽然收到了三条消息，有明确分数的只有第一份，覆盖率是 1 ÷ 2 ＝ 50%。要是第一份又传来 1 分，两次分数冲突，得先查清楚。</div>
    </details>
    <Log items={rows} label="原始回执"/>
    {step===0?<p>相同分数重送只计一次。明确的 0 分也算已判。同一份卷既报 0 又报 1，先隔离查证。超时和异常都没给出有效分数。</p>:<>
      <p>第一步已判 {ids(before.judged)}，覆盖率 {before.coverage}%。又收到下面几条回执，确认都属于原卷和同一版评分器。请合并两批再核对。</p>
      <Log items={extra} start={rows.length+1} label="新增回执"/>
    </>}
    {step<2?<form onSubmit={submit} autoComplete="off">
      <p className="rc-tip">{step?'把没回信、只有异常或超时、分数冲突的卷都列入待查。':'前四格填编号，多个字母可连写。'}覆盖率用已判份数除以应交份数。</p>
      <div className="rc-fields">{fields[step].map(([name,label])=>{
        const percent=name==='coverage';
        const invalid=error?.name===name;
        return <div key={name} className="rc-field">
          <label>
            <span>{label}{percent?'（%）':''}</span>
            <input type="text" inputMode={percent?'decimal':'text'} autoCapitalize="characters"
              name={name} maxLength={32} value={values[name]||''} spellCheck={false}
              placeholder={percent?'百分数':'填编号'} aria-invalid={invalid} aria-describedby={invalid?'rc-hint':undefined}
              onChange={e=>{fill({...values,[name]:e.target.value});if(invalid)setError(null)}}/>
          </label>
          {invalid&&<small id="rc-hint" role="alert">{error.message}</small>}
        </div>;
      })}</div>
      <button type="submit">{step?'提交复核结果':'核对并收下一批'}</button>
    </form>:<div className="rc-finish">
      <strong>已判 {ids(after.judged)}，覆盖率 {after.judged.length} ÷ 8 ＝ {after.coverage}%</strong>
      <p>{ids(before.duplicate)} 的同分回执只计一份。
        {after.missing.length>0&&ids(after.missing)+' 没有回信，先查派发记录。'}
        {after.pending.length>0&&ids(after.pending)+' 仍无有效判分，核实环境后再决定能否补判。'}
        {ids(after.conflict)} 分数冲突，核对原始报告，不能仅凭到达顺序选一个分数。</p>
      <p>这批要求八份齐备，先暂缓更新。{temporary?'本次记录暂存在内存中。':'已记入修炼手记。'}</p>
      <div><button type="button" onClick={()=>{deal(newBatch(Math.random,before));changeStep(0)}}>换一组数据</button>
      <Link to="/progress/#evidence">查看修炼手记 →</Link></div>
    </div>}
  </section>;
}
