import React,{useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {readEvents} from './events.js';
import {pct} from './training.js';
import './TraceDesk.css';

function Attempt({item}){
  const {key,sent,sum,arrivals,recovered,answer,value,score}=item;
  return <article className="vt-attempt">
    <h4>{key}</h4>
    <div><span>第 {sent} 行 · 发题</span><b>{item.a} + {item.b}</b></div>
    <div><span>{recovered?'原表缺失 · 第 '+recovered+' 行补回':'第 '+arrivals.join('、')+' 行 · 收到'}</span>
      <b>工具返回 {sum}{arrivals.length>1?'（重复）':''}</b></div>
    <div><span>第 {answer} 行 · 最终交卷</span>
      <b data-missed={score===0}>写了 {value} · 得 {score} 分</b></div>
  </article>;
}
function Reader({rows}){
  const [stage,select]=useState(0);
  const [pair,choose]=useState(0);
  const [prediction,pick]=useState(null);
  const row=rows[stage];
  const attempts=row.pairs[pair];
  const different=attempts[0].score!==attempts[1].score;
  function move(i,j){
    select(i);choose(j);pick(null);
  }
  const contrast=row.pairs.findIndex(([a,b])=>(a.score!==b.score)!==different);
  return <div className="vt-reader">
    <div className="vt-controls">
      <div role="group" aria-label="训练步数">{rows.map((r,i)=>
        <button type="button" data-trace-step={r.step} key={r.step} aria-pressed={stage===i}
          aria-label={'第 '+r.step+' 步'} onClick={()=>move(i,0)}>{r.step}</button>)}</div>
      <label>同题两份
        <select value={pair} onChange={e=>move(stage,Number(e.target.value))}>
          {row.pairs.map(([a],i)=><option key={i} value={i}>第 {i+1} 组 · {a.a} + {a.b}</option>)}
        </select>
      </label>
    </div>
    <div aria-live="polite">
      <p>第 {row.step} 步 · 16 条回信，有 {row.unique} 个不同编号。{stage===0?'A 来了两次，B 从原件补回。':'本步所有编号都齐了。'}
        <small> 见第 {row.audit} 行 audit</small></p>
      <div className="vt-columns">{attempts.map(item=><Attempt key={item.key} item={item}/>)}</div>
    </div>
    <div className="vt-predict">
      <strong>只看这两份答卷，能学出哪种回答更好吗？</strong>
      <div>{['不能','能'].map((label,i)=>
        <button key={label} type="button" aria-pressed={prediction===!!i} onClick={()=>pick(!!i)}>{label}</button>)}</div>
    </div>
    <div aria-live="polite">{prediction!==null&&<>
      <div className="vp-callout"><b>{prediction===different?'想对了。':'再看看最终得分。'}</b>
        {different?'一份得 1 分，一份得 0 分。两份都收到了正确回信，只有照抄结果的那份能拿分。':
          '两份都得 '+attempts[0].score+' 分。它们与本组均分的差都是 0，这一组没有提供比较信号。'}
        <div>把两份得分和本组均分比较，再按本实验的标准差缩放，得到的优势分别是 {attempts.map(a=>a.advantage.toFixed(3)).join(' 和 ')}。</div>
      </div>
      <p>整步共有 {row.signal} / 8 组分出了高低。综合八组后，模型照抄工具结果的概率从 {pct(row.before)} 变为 {pct(row.after)}。<small> 第 {row.updated} 行 updated</small></p>
      {contrast>=0&&<button type="button" className="arl-link vt-contrast" onClick={()=>move(stage,contrast)}>
        换一组{different?'同分':'不同分'}的看看 →</button>}
    </>}</div>
  </div>;
}
export default function TraceDesk(){
  const url=useBaseUrl('/labs/pairs-events.jsonl');
  const [source,set]=useState(null);
  const [busy,wait]=useState(false);
  const [error,fail]=useState('');
  async function load(file){
    if(busy)return;
    wait(true);fail('');set(null);
    try{
      let text;
      if(file){
        if(file.size>256*1024)throw Error('文件超过 256 KB。请用本项目一次连续训练的 events.jsonl。');
        text=await file.text();
      }else{
        const resp=await fetch(url);
        if(!resp.ok)throw Error();
        text=await resp.text();
      }
      set({rows:readEvents(text),local:!!file});
    }catch(e){fail(e.message&&!/fetch/i.test(e.message)?e.message:'载入失败。请重试或在本机选择 events.jsonl。');}
    finally{wait(false);}
  }
  return <section className="vt-desk vp-panel" id="trace" aria-labelledby="vt-title">
    <div className="arl-kicker">原始记录<em/>六步 · 96 次尝试</div>
    <h2 id="vt-title">跟着师父读 CPU 日志</h2>
    <p>同一个工具都返回 68，为什么有人得零分？打开样例，按编号追踪发题、工具回信和最终交卷。行号对应日志原文。</p>
    <div className="vt-actions">
      <button type="button" className="arl-btn vt-demo" disabled={busy} onClick={()=>load()}>{busy?'读取中…':'回放样例日志'}</button>
      <a href={url} download="events.jsonl">下载原始日志</a>
      <a href="#delivery">在自己电脑上复现 →</a>
    </div>
    <details><summary>读取自己的 events.jsonl</summary>
      <p>选下方 CPU 脚本一次连续跑完六步生成的日志。只在本浏览器核对编号、回信、判分和每步汇总，不上传或保存文件。</p>
      <input type="file" aria-label="读取训练日志" accept=".jsonl,.txt" disabled={busy}
        onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)load(f);}}/>
    </details>
    {error&&<div className="vp-message" role="alert" data-failed="true">{error}</div>}
    {source&&<><small role="status">{source.local?'本机文件':'示例日志'} · 301 行 · 通过六步核对</small>
      <Reader rows={source.rows}/></>}
    <small>数据来自项目内的 Python 单参数实验，第一步故意重复和漏发回信。课堂收件表调整了到达顺序。这里的预测可反复试，不计入验收。</small>
  </section>;
}
