import React, {useId, useState} from 'react';
import {allocate, allocateResult, budgetMiB, footprint, incoming, loadResult, pool, residents} from './kiln.js';
import './kiln.css';

// The same cauldron reacts to real occupancy in both the full-size cache
// and the tiny twelve-page pool. The artwork is decorative; the ledger
// directly below exposes all values as text.
function Furnace({ratio, reading}) {
  const id = useId().replace(/[^a-zA-Z0-9-]/g,'');
  const paint = key=>'url(#'+id+key+')';
  const over = ratio>1;
  return <div className="wk-forge" data-over={over}>
    <svg viewBox="-140 0 640 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id+'sky'} x2="0" y2="1">
          <stop stopColor="var(--wk-sky)"/><stop offset=".72" stopColor="var(--wk-mist)"/>
        </linearGradient>
        <linearGradient id={id+'stone'} x2=".2" y2="1">
          <stop stopColor="var(--wk-peak)"/><stop offset="1" stopColor="var(--wk-mist)"/>
        </linearGradient>
        <linearGradient id={id+'bronze'}>
          <stop stopColor="#492e27"/><stop offset=".19" stopColor="#af7241"/>
          <stop offset=".36" stopColor="#ebc17b"/><stop offset=".72" stopColor="#8c522d"/>
          <stop offset=".9" stopColor="#53362a"/><stop offset="1" stopColor="#905729"/>
        </linearGradient>
        <radialGradient id={id+'glow'}>
          <stop stopColor="#fffec6"/><stop offset=".35" stopColor="#f9963d" stopOpacity=".82"/>
          <stop offset="1" stopColor="#c83716" stopOpacity="0"/>
        </radialGradient>
        <g id={id+'pine'}>
          <path fill="none" stroke="#493b30" strokeWidth="2.7" d="M0 2Q2-20-5-26Q-19-38-6-53M-2-21l12-13 10-1M-7-29l-20-4M-10-43l14 4"/>
          <path fill="currentColor" d="M-41-34l8-2 3-5 16 3 9 6-21 2-14-1M0-35l9-5 13-1 10 6-14 3H2M-23-49l6-5 11-5 9 6 8 4-15 3-14-1M-8-42l13-6 12 5 6 4H-3"/>
        </g>
      </defs>
      <path fill={paint('sky')} d="M-140 0h640v124h-640z"/>
      <circle fill="#ffdf94" cx="88" cy="32" r="19" opacity=".94"/>
      <path fill={paint('stone')} opacity=".62" d="M-140 41l88-25 40 37 27-16 16 5 19-28 17 23 23 15 19-17 28 18 18-16 38 8 26-33 11 3 11 23 21-13 33 31 36-44 17 14 27-7 39 38 76-12v79h-620z"/>
      <path fill={paint('stone')} d="M-140 56l47-41 41 33 24-8 15 11 31-35 18 18 14 3 26 32 30-6 9-11 28 29 74-3 22-36 24 20 28-8 25 11 21-21 19-7 34-42 37 51 63-14 10 35v57h-640z"/>
      <path fill="var(--wk-mist)" opacity=".62" d="M26 35l7-4 14 10-5 1 6 8-9-4zM-6 47l24-26-5 27-4-11zM338 45l16-6 18-13-24 31zM88 66l23-11-6 9z"/>
      <g fill="var(--wk-mist)" opacity=".76" className="wk-haze">
        <path d="M-130 55q74-4 145 6t121 0Q70 78-5 65T-130 55M172 56q42-9 88 0t119-6q-47 20-143 8z"/>
        <path d="M43 27q39 9 92 2-32 10-92-2M314 17q30 9 94-1-57 15-94 1"/>
      </g>
      <path fill="var(--wk-rock)" d="M-140 78l95-20 55 18 45-4 34 8 47 25 96-8 53-26 17 7 63-13 43-8 92 17v50h-640z"/>
      <g transform="translate(283 74)">
        <path fill="#6b3e31" d="M-13 2v-20h27V2M-9-18v-11H9v11"/>
        <path fill="#ffe6ac" d="M-9-3v-10h2v10zm8 0v-10h3v10zm8 0v-10h2v10zM-3-21v-6h6v6z"/>
        <path fill="#40372f" stroke="#c68e4f" d="M-24-20q6 4 24-7 16 11 24 7l-5 5H-19ZM-17-32Q-7-29 0-41q6 12 17 9l-4 4h-26Z"/>
        <path stroke="#56372c" d="M0-39v-7"/>
      </g>
      <use href={'#'+id+'pine'} transform="translate(48 92) scale(.9)" color="#a34329"/>
      <use href={'#'+id+'pine'} transform="translate(17 85) scale(.64)" color="#77382b"/>
      <use href={'#'+id+'pine'} transform="translate(327 80) scale(.85)" color="#a44f29"/>
      <path fill="#413432" d="M-140 91l159 3 40-11 35 15 20 1 26-10 34 5 57-4 39 19 29-12 36-5 20-12 63 20 82-22v46h-640z"/>
      <path fill="#ba6336" d="M7 124q38-16 100-14t52-14q6 9-28 13l-23 6 29-1-68 10M202 111q-12-11 73-1l29-6-13 8-55 3 9 9h-41z"/>
      <path stroke="#ffd077" opacity=".9" fill="none" d="M56 120l35-6 13-3 33-1M244 118l-12-5 52-1"/>
      <ellipse cx="180" cy="99" rx="77" ry="39" opacity={.24+Math.min(1,ratio)*.76} fill={paint('glow')}/>
      <g fill={paint('bronze')} stroke="#47322a" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M154 82l-10 28 10 1 11-27M207 82l10 28-10 1-11-27"/>
        <path fill="none" stroke={paint('bronze')} strokeWidth="6" d="M155 60c-16-26-44-6-8 12m58-12c16-26 44-6 8 12"/>
        <path d="M142 52C145 88 152 91 180 92C208 91 215 88 218 52Z"/>
        <path d="M143 53q37 9 74 0l-1 14q-36 11-72 0Z" fill="#27403c"/>
        <path d="M137 42q2 5 15 1l28-12 28 12q13 4 15-1l-5 10q-38 9-76 0Z"/>
        <path d="M172 35l3-7q-3-8 5-12 8 4 5 12l3 7z"/>
        <path stroke="#ffe4a9" strokeWidth="1" fill="none" d="M142 47q38 8 76 0M148 58l6 7 7-5 7 7 12-5 12 5 7-7 7 5 6-7M151 78q29 12 58 0"/>
        <circle cx="180" cy="67" r="11" fill="#704036" stroke="#efbd73"/>
        <path fill={over?'#ff6939':'#f9cf79'} d="M180 59l6 8-6 8-6-8z"/>
      </g>
      <g transform={'translate(180 110) scale('+(.55+ratio*.46)+')'}>
        <g className="wk-flame">
          <path fill="#ec5825" d="M-30 0q-7-13 0-23 0 8 9 9-3-13 7-23-1 12 9 16 7-5 1-24 18 11 17 25l8-6v10q10-3 11-19 8 26-3 35z"/>
          <path fill="#ffcf58" d="M-22 0l-4-12 11 4-1-15L-4-9l7-21 7 20 6-6 1 8 11-10-4 18z"/>
          <path fill="#fff1b7" d="M-11 0l5-12L0-6l5-9 6 15z"/>
        </g>
      </g>
      <g fill="#ffd682">{[127,217,135,232,189,152].map((x,i)=>
        <circle key={x} className="wk-ember" cx={x} cy={92-i%3*12} r={i%2+1} style={{animationDelay:-i*.43+'s'}}/>)}</g>
    </svg>
    <div className="wk-heat"><i style={{width:Math.min(ratio,1)*100+'%'}}/></div>
    <output>{reading}</output>
  </div>;
}

function Cache({round, boosted, onAttempt, resetFeedback}) {
  const [count,setCount] = useState(5);
  const [hold, setHold] = useState([]);
  const length = round ? 2049 : 2048;
  const active = round ? 8-hold.length : count;
  const {pages, unit, used, free, spareSlots} = footprint(length, active);
  function set(n) {
    resetFeedback();
    setCount(n);
  }
  return <>
    <p className="wd-question">{round ?
      '原来 8 条请求都能放下。每条多存 1 个词元后，空间超了。点选要暂停的请求，尽量多留几条。' :
      '把显卡的存储空间想成一个炉子。拖动滑块，试试 2048 MiB 最多能装几条请求的数据。'}</p>
    <p className="wd-note">{round?'每条现有 2049 个词元。点一次暂停，再点恢复。':'每条请求要存 2048 个文字片段，叫词元。MiB 是容量单位。'}每页最多放 16 个词元，占 2 MiB。每条单独算，没装满也占一页。</p>
    <Furnace ratio={used/budgetMiB} reading={<>
      <span>{used} / {budgetMiB} MiB</span>
      <b>{free<0?'超出 ':'剩余 '}{Math.abs(free)} MiB</b></>}/>
    {round===0?<div className="wk-regulator">
      <strong>入炉 {count} 条</strong>
      <button type="button" className="wd-btn" disabled={count===1} aria-label="减一条" onClick={()=>set(count-1)}>−</button>
      <input type="range" min="1" max="10" value={count} onChange={e=>set(Number(e.target.value))} aria-label="同时放入的请求数"/>
      <button type="button" className="wd-btn" disabled={count===10} aria-label="加一条" onClick={()=>set(count+1)}>+</button>
    </div>:<div className="wk-orders" role="group" aria-label="切换请求是否暂缓">
      {Array.from({length:8},(_,i)=>i+1).map(n=>
        <button type="button" key={n} className="wd-btn wk-order" aria-pressed={hold.includes(n)}
          aria-label={'暂缓第 '+n+' 条'} onClick={()=>{resetFeedback(); setHold(toggle(hold,n));}}>
          <b>{n}</b>{hold.includes(n)?'暂缓':'保留'}
        </button>)}
    </div>}
    {boosted&&<div className="wk-reckon"><span>每条 {pages} 页 × 2 MiB = {unit} MiB</span><span>末页空 {spareSlots} 格</span><span>{active} 条共 {used} MiB</span><span>加一条需 {used+unit} MiB</span></div>}
    <button type="button" className="wd-btn wd-primary" onClick={()=>onAttempt(...loadResult(length,active))}>
      {round?'确认保留 '+active+' 条':'检查容量'}</button>
  </>;
}

function toggle(list, name) {
  return list.includes(name) ? list.filter(n=>n!==name) : [...list,name];
}

function Recycle({release, setRelease, onAttempt, resetFeedback}) {
  const [accept, setAccept] = useState([]);
  const {slots, free, capacity} = allocate(release, accept);
  const used = pool.length-free;
  return <>
    <p className="wd-question">现在总共只有 12 页。把已结束的请求占的页收回来，尽量多接几单。每单都得有足够的页。</p>
    <Furnace ratio={used/pool.length} reading={<>
      <span>可分配 {capacity} 页</span><b>{free<0?'还缺 ':'余下 '}{Math.abs(free)} 页</b></>}/>
    <div className="wk-pool" aria-label="小炉分页预览">
      {slots.map((name,i)=><span key={i} data-status={!name?'blank':pool[i]===name?'old':'new'}>{name||'空'}</span>)}
    </div>
    <p className="wd-note">先点要回收的旧单。上面每格是 1 页，字母表示哪一单占着这一页。</p>
    <div className="wk-tree">
      {residents.map(r=><button key={r.name} type="button" className="wd-btn wk-old" aria-pressed={release.includes(r.name)}
        onClick={()=>{resetFeedback(); setRelease(toggle(release,r.name));}}>
        <b>{r.name} · {r.pages} 页</b>{release.includes(r.name)?'要回收':r.done?'已结束':'生成中'}
      </button>)}
    </div>
    <p className="wd-note">再点要接的新单，预览这些页怎么用。</p>
    <div className="wk-tree">
      {incoming.map(r=><button key={r.name} type="button" className="wd-btn wk-new" aria-pressed={accept.includes(r.name)}
        onClick={()=>{resetFeedback(); setAccept(toggle(accept,r.name));}}>
        {r.name} · {r.pages} 页
      </button>)}
    </div>
    <button type="button" className="wd-btn wd-primary" onClick={()=>onAttempt(...allocateResult(release,accept))}>检查接单 · {accept.length} 单</button>
  </>;
}

export default function Kiln({round, relics=[], resetFeedback, onAttempt}) {
  const [boosted, setBoosted] = useState(false);
  const [release, setRelease] = useState([]);
  function invoke() {
    if (round<2) return setBoosted(!boosted);
    resetFeedback();
    setRelease(residents.filter(r=>r.done).map(r=>r.name));
  }
  return <div className="wd-kiln">
    {round<2?<Cache {...{round,boosted,resetFeedback,onAttempt}}/>:
      <Recycle {...{release,setRelease,resetFeedback,onAttempt}}/>}
    {relics.includes('tower')&&<button type="button" className="wk-seal" aria-expanded={round<2?boosted:undefined} onClick={invoke}>
      复卷印 · {round===2?'回收已结束的单':boosted?'合起页账':'逐页核账'}
    </button>}
  </div>;
}
