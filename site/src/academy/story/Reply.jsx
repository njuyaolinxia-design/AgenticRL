import React,{useRef,useState} from 'react';
import {Icon} from '../common';
import {byId} from '../world/regions';
import {letters,hints,choose,normalizeVariant,versionsAt,readNumber,grade,usable} from './puzzles.js';
import './Reply.css';

const cardNumbers=[1,2,3,4];
const roles=['观察','动作','奖励'];
const origins=['助手收到','助手执行','系统评分'];
const machine=['甲','乙'];
const numeric={
  mill:['还剩几份没判？','份'],
  kiln:['同时最多能开几份？','份'],
  lake:['补齐后，四份的平均分是多少？','分'],
  tower:['重启后还要补发几份？','份'],
  peak:['选中的线平均每秒交付几份有效答卷？','份/秒'],
};

function Slip({n,picks,pick,children,disabled}){
  return <button type="button" data-pick={n} disabled={disabled} aria-pressed={picks.includes(n)} onClick={()=>pick(n)}>
    {children}
  </button>;
}
function Stats({items}){
  return <div className="sr-stats">{items.map(([k,v])=><span key={k}>{k}<b>{v}</b></span>)}</div>;
}
function Pairing({labels,picks,clear}){
  return <div className="sr-line">
    <small role="status">{picks.length<labels.length?'下一张选「'+labels[picks.length]+'」':'顺序排好了，可以寄信。'}</small>
    <button type="button" data-reply="clear" disabled={!picks.length} onClick={clear}>清空重排</button>
  </div>;
}

function Ferry({s,tool,picks,pick,clear}){
  return <>
    <p>加法助手的三张便笺散了。请按<b>观察、动作、奖励</b>的顺序点选。</p>
    <div className="sr-pile">{s.cards.map(({text,role},i)=>{
      const assigned=roles[picks.indexOf(i+1)];
      return <Slip key={i} n={i+1} {...{picks,pick}}>
        <b>{assigned||'待选'}</b>
        <span>{tool&&<em>{origins[role]}</em>}{text}</span>
      </Slip>;
    })}</div>
    <Pairing labels={roles} {...{picks,clear}}/>
  </>;
}

function Mill({s,tool}){
  return <>
    <p>工坊的卷子在等判分。每秒先收新卷，再判分。没判完的留到下一秒，空出来的工位不能提前判未来的卷。</p>
    <Stats items={[['原来排队',s.start+' 份'],['每秒送来',s.arrive+' 份'],['每秒最多判',s.serve+' 份']]}/>
    {tool&&<div className="sr-clue">
      <b>把一秒拆开看</b>
      <div className="sr-marks">送来 {s.arrive} 份<span>{Array.from({length:s.arrive},(_,i)=><i key={i}/>)}</span></div>
      <div className="sr-marks">能判 {s.serve} 份<span>{Array.from({length:s.serve},(_,i)=><i key={i}/>)}</span></div>
      <small>从排队数出发，每秒先加上面一排，再减下面一排，最少为零。</small>
    </div>}
  </>;
}

function Kiln({s,tool,answer}){
  const n=readNumber(answer);
  const used=s.model+s.reserve+(n??0)*s.per;
  return <>
    <p>一张卡有 <b>{s.card} GiB</b> 显存。用同一个模型同时写多份答案，模型只放一次。预留空间不能借用，每份缓存都要放全。</p>
    <Stats items={[['模型',s.model+' GiB'],['预留',s.reserve+' GiB'],['每份缓存',s.per+' GiB']]}/>
    {tool&&<div className="sr-clue">
      <b>{n===null?'模型和预留先占一段，填写份数试排。':'试开 '+n+' 份，含预留共需 '+used+' GiB。'}</b>
      <div className="sr-bar" aria-hidden="true">
        {[s.model,s.reserve,(n||0)*s.per].map((size,i)=><i key={i} style={{width:100*size/s.card+'%'}}/>)}
      </div>
      <small>依次是模型、预留、缓存。{used>s.card?'已超出卡的容量。':'空白处可用。'}</small>
    </div>}
  </>;
}

function Gate({s,tool,picks,pick}){
  const when=picks[0];
  return <>
    <p>两台机器要一起改用 v{s.version}。新模型装好时会发就绪回执，收到的当秒就可接单。点选两台都能用新版的<b>最早时刻</b>。</p>
    <Stats items={s.ready.map((n,i)=>[machine[i]+'机就绪','第 '+n+' 秒'])}/>
    <div className="sr-time">{[1,2,3,4,5,6].map(n=>
      <Slip key={n} {...{picks,pick,n}}>{n} 秒</Slip>
    )}</div>
    {tool&&<div className="sr-clue">
      <b>{when?'试查第 '+when+' 秒':'点一个时刻，查两台机器装的版本。'}</b>
      {when&&<div className="sr-scan">{versionsAt(s,when).map((v,i)=>
        <span key={i} data-warn={v<s.version}>{machine[i]}机 · v{v}</span>)}</div>}
    </div>}
  </>;
}

function Lake({s,tool,picks,pick}){
  const n=picks[0];
  const missing=n&&s.scores[n-1]===null;
  return <>
    <p>同一题有四份答案，一份判分超时。点那份取回补判结果，再算整组均分。改选会撤回上次取到的结果。</p>
    <div className="sr-tags">{s.scores.map((value,i)=>
      <Slip key={i} n={i+1} {...{picks,pick}}>
        <small>第 {i+1} 份</small>
        <b>{value===null?(missing?s.back+' 分':'空白'):value+' 分'}</b>
        {tool&&<em>{value===null?(missing?'已补判':'没回信'):'有回信'}</em>}
      </Slip>
    )}</div>
    <div className="sr-clue" role="status">{n?
      missing?'已收到第 '+n+' 份补判结果，得 '+s.back+' 分。':'第 '+n+' 份已经判过了，没有发出补判请求。':
      '先找没有判分记录的答卷。四份齐了，再求平均。'}</div>
  </>;
}

function Bamboo({s,tool,picks,pick,clear}){
  const labels=s.calls.map(([id])=>id+' 号');
  return <>
    <p>助手向加法工具发了两次请求。三封回信乱了顺序，还混进一封旧信。按<b>请求发出的先后</b>点选两封回信。</p>
    <div className="sr-calls">{s.calls.map(([id,a,b],i)=>
      <span key={id}>第 {i+1} 次 · <b className={tool?'sr-ring':''}>{id} 号</b>　算 {a} + {b}</span>
    )}</div>
    <div className="sr-pile">{s.returns.map(([id,sum],i)=>
      <Slip key={i} n={i+1} {...{picks,pick}} disabled={picks.length===2&&!picks.includes(i+1)}>
        <b>{picks.includes(i+1)?'第 '+(picks.indexOf(i+1)+1)+' 次':'待配'}</b>
        <span><strong className={tool?'sr-ring':''}>{id} 号</strong> 回信 · {sum}</span>
      </Slip>
    )}</div>
    <Pairing {...{labels,picks,clear}}/>
    {tool&&<small>对照圈出的调用号。两次请求的结果可能相同。</small>}
  </>;
}

function Tower({s,tool,picks,pick}){
  return <>
    <p>这组要收四份答案，断电时还没收齐。请点亮<b>所有已交卷</b>的答卷，再算缺几份。</p>
    <div className="sr-tags">{cardNumbers.map(n=>
      <Slip key={n} {...{n,picks,pick}}>
        <small>第 {n} 份</small><span>有草稿</span>
        <b>{s.submitted.includes(n)?'已交卷':'未交卷'}</b>
      </Slip>
    )}</div>
    {tool&&<div className="sr-clue">
      <b>分别查两本账</b>
      <div className="sr-scan"><span>存过草稿</span><span>已选交卷</span></div>
      <div className="sr-scan"><span>4 份</span><span>{picks.length} 份</span></div>
      <small>保存草稿只记录做题过程。补发量还得看交卷印。</small>
    </div>}
  </>;
}

function Peak({s,tool,picks,pick}){
  return <>
    <p>两条线跑同一套加法题，验收规则相同。写完的答卷中有些被退回。选出<b>每秒交付有效答卷更多</b>的线，再算它的有效吞吐。</p>
    <div className="sr-plans">{s.map((r,i)=>
      <Slip key={i} n={i+1} {...{picks,pick}}>
        <b>第 {i+1} 条线</b>
        <span>写完 {r.written} 份</span><span>退回 {r.rejected} 份</span><span>总用时 {r.seconds} 秒</span>
        {tool&&<div className="sr-bar" aria-hidden="true"><i style={{width:100*usable(r)/r.written+'%'}}/></div>}
      </Slip>
    )}</div>
    {tool&&<div className="sr-clue">每条横线表示各自写完的全部答卷，实心段代表有效占比。还要考虑总用时。</div>}
  </>;
}
const bodies={ferry:Ferry,mill:Mill,kiln:Kiln,gate:Gate,lake:Lake,bamboo:Bamboo,tower:Tower,peak:Peak};

function Play({id,index,equipped,onResult,next}){
  const [picks,select]=useState([]);
  const [answer,write]=useState('');
  const [assist,toggle]=useState(false);
  const [sent,show]=useState(null);
  const hasTool=equipped===id;
  const tool=hasTool&&assist;
  const s=letters[id][index];
  const Task=bodies[id];
  const mark=grade(id,index,picks,answer);
  function pick(n){
    select(choose(id,picks,n));
    show(null);
  }
  function submit(){
    if(mark.incomplete||sent)return;
    show(mark);
    onResult(mark.ok,mark.message,index);
  }
  return <>
    {hasTool&&<button type="button" data-reply="tool" aria-pressed={tool} onClick={()=>toggle(!assist)}>
      {tool?'收起':'启用'}{byId(id).reward} · {hints[id]}
    </button>}
    <fieldset className="sr-task" disabled={sent?.ok} aria-label="工坊回信练习">
      <Task {...{s,picks,pick,answer,tool}} clear={()=>{select([]);show(null);}}/>
      {numeric[id]&&<label className="sr-num">
        <b>{id==='mill'?s.seconds+' 秒后，':''}{numeric[id][0]}</b>
        <span><input name="sr-answer" autoComplete="off" inputMode={id==='lake'?'decimal':'numeric'}
          maxLength={id==='lake'?7:3} value={answer}
          onChange={e=>{write(e.target.value);show(null);}}/>{numeric[id][1]}</span>
      </label>}
    </fieldset>
    {!sent?.ok&&<div className="sr-line">
      <button type="button" data-reply="submit" disabled={!!sent||mark.incomplete} onClick={submit}>寄给砚舟师父</button>
      <small>{sent?'改一改，再寄一次。':mark.incomplete?mark.message:'准备好就可以寄信。'}</small>
    </div>}
    <div role="status">
      {sent&&<div className="sr-outcome" data-ok={sent.ok}>
        <b>砚舟师父 · {sent.ok?'回信通过':'再查一处'}</b>
        <p>{sent.message}</p>
        {sent.ok&&<button type="button" data-reply="again" onClick={next}><Icon name="refresh" size={16}/>换一组练习</button>}
      </div>}
    </div>
  </>;
}

export default function Reply({id,equipped,onResult,onRestart,variant=0}){
  const [index,change]=useState(()=>normalizeVariant(variant));
  const top=useRef(null);
  function next(){
    onRestart?.();
    change((index+1)%letters[id].length);
    top.current?.focus();
    top.current?.scrollIntoView({block:'start'});
  }
  return <div className="sr-reply" data-realm={id} data-variant={index}>
    <div className="sr-top" ref={top} tabIndex={-1}>加法工坊 · 教学记录 · 第 {index+1} 组 / {letters[id].length} 组</div>
    <Play key={id+index} {...{id,index,equipped,onResult,next}}/>
  </div>;
}
