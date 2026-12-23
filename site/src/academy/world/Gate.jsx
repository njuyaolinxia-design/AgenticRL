import React, {useId, useState} from 'react';
import {age, auditResult, batchResult, currentVersion, doors, opening, parcels, receipts, releaseResult, stamps} from './gate.js';
import './gate.css';

function Watchtower({x, open}) {
  return <g transform={'translate('+x+' 75)'}>
    <path fill="#895436" stroke="#463335" d="M-29 9l6-14h46l6 14M-18-4v-28h36v28M-12-30v-17h24v17"/>
    <path fill="#d6a56a" d="M-25 1h50v4h-50M-16-28h32v5h-32M-10-43h20v5h-20"/>
    <path fill="#382f2b" d="M-7 5v-19a7 7 0 0 1 14 0V5z"/>
    {open&&<path fill="#ffe096" d="M-6 4v-17a6 6 0 0 1 12 0V4zM-14-20h4v11h-4m24-11h4v11h-4m-17-21h3v6h-3m10-6h3v6H3"/>}
    <path d="M-31-32q7 7 24-4H7q17 11 24 4l-6 6h-50ZM-23-47Q-8-43 0-56q8 13 23 9l-6 6h-34Z"
      fill="#28403f" stroke="#ebc686" strokeWidth="1.4"/>
    <path d="M0-54v-9M-21-27v22m42-22v22M-20-8h40" stroke="#613627" strokeWidth="2"/>
    <g className="wg-lanterns">
      {[-25,25].map(dx=><g key={dx} transform={'translate('+dx+' -25)'}>
        <path stroke="#6c3527" d="M0 0v19"/>
        <ellipse cy="9" rx="3.6" ry="5.3" fill={open?'#ffdb68':'#a33a25'} stroke="#8e3925"/>
      </g>)}
    </g>
  </g>;
}

function Pass({tick, round, boosted}) {
  const id = useId().replace(/[^a-zA-Z0-9-]/g,'');
  const fill = name=>'url(#'+id+name+')';
  const routeOpen = tick>=opening;
  return <div className="wg-view">
    <svg viewBox="-140 0 640 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id+'sky'} x2="0" y2="1">
          <stop stopColor="var(--wg-sky)"/><stop offset=".7" stopColor="var(--wg-haze)"/>
        </linearGradient>
        <linearGradient id={id+'spire'} x2=".1" y2=".94">
          <stop stopColor="var(--wg-peak)"/><stop offset="1" stopColor="var(--wg-haze)"/>
        </linearGradient>
        <g id={id+'crag'}>
          <path fill={fill('spire')} d="M-53 1l21-31 5-38 13-5 4-26h12l9 13 16 9 4 40L50 2z"/>
          <path fill="var(--wg-haze)" opacity=".47" d="M-17-48l7-39-5 26 6-7-5 26-14 14zM3-96l12 18 7 30-12-15-3 30z"/>
          <path fill="var(--wg-peak)" d="M-21-95l10-6 4-5 20 3 8 5-18 2-8-2z"/>
        </g>
      </defs>
      <path fill={fill('sky')} d="M-140 0h640v122h-640z"/>
      <circle cx="171" cy="40" r="27" fill="var(--wg-sun)"/>
      <path fill={fill('spire')} opacity=".6" d="M-140 51l60-15 26 17 51-31 32 26 35-17 39 30 19-17 18 8 24-4 20 18 13-8 20-34 10 4 18 31 46-21 33 28 62-40 34 12 21-16 68 31v72h-649z"/>
      {[[-105,126,1],[-44,127,1.2],[2,119,.73],[117,102,.83],[147,120,.53],[211,106,.55],[246,123,1.05],[358,108,.85],[395,121,1.12],[454,120,.95]].map(([x,y,s])=>
        <use key={x} href={'#'+id+'crag'} transform={'translate('+x+' '+y+') scale('+s+')'}/>)}
      <g className="wg-cloud" fill="var(--wg-haze)" opacity=".8">
        <path d="M-114 43q91 19 181 2t136-14q-35-4-132 21T-114 43M225 39q29-6 109-1t150-8q-78 18-144 12t-115-3"/>
        <path d="M65 78q64-25 128-11t162-15q-52 32-167 20T65 78"/>
      </g>
      <g fill="none" stroke="#614633">
        <path d="M86 65q94 31 188 0M86 77q94 33 188 0" strokeWidth="1.8"/>
        {Array.from({length:15},(_,i)=>i+1).map(i=><path key={i} d={'M'+(86+i*11.75)+' '+(65+i*(16-i)/4)+'v13'}/>)}
        <path d="M86 81q94 33 188 0" strokeWidth="4"/>
        <path d="M86 81q94 33 188 0" stroke="#fae4b1" strokeWidth="1.25" strokeDasharray="5 2"/>
        {routeOpen&&<path className="wg-trail" d="M86 74q94 31 188 0" stroke="#fff1a5" strokeWidth="2.6" strokeDasharray="4 6"/>}
      </g>
      <path fill="var(--wg-front)" d="M-140 67l86 2 28 27 39-7 12-16 75 5 15 20-22 10-3 14h-230zM244 122l9-11-9-10 13-22 56-10 13 4 35 11 71-26 68 20v44z"/>
      <path fill="#9a966c" d="M21 80l64-4 32 9-9 4-12-5-48 2-7 16-17-6-3-9zM252 81l41-10 21 5 25 6-38-1-32 3-6 9-4-8z"/>
      <path fill="var(--wg-peak)" d="M6 121l17-32 15 10-15 10-4 13zM56 92l23-3-24 32-14-9zM299 86l14 32-21-13-4 11-17-22z"/>
      {doors.map((d,i)=><Watchtower key={d.name} x={i?288:72} open={tick>=d.at}/>)}
      <g transform={'translate('+(round===0?(routeOpen?214:124):round===1?180:120+60*(tick-5))+' 47)'}>
        <g className="wg-crane" stroke="#363d38" strokeLinejoin="round" strokeWidth=".7">
          <path fill="none" d="M-11 1l-24 5m22-3-20 5"/>
          <path fill="#fdf6df" d="M-21 3q6-7 17-5L-20-17l17 5L2-3l14 1Q26-6 26-3l-7 4L3 2Q-11 6-21 3Z"/>
          <path fill="#d74f35" d="M20-3q6-5 7 0z"/>
          <path fill="#342f2c" d="M24-3l10 2-10 1M-22 3l11-3-7 5z"/>
          <path fill="#fdfbf0" d="M-8 1l12-2Q0-19-16-25l-9-5 3 8 7 7z"/>
          <path fill="#384643" d="M-25-30l12 10-10-3 16 13-11-4 13 12-8-3-10-12z"/>
          <path fill="#b8492d" d="M-8 2h8v7h-8z"/>
        </g>
      </g>
      <path fill="var(--wg-haze)" opacity=".74" d="M-140 111q92 25 188-1t169 3q54 18 137-5t146 2v16h-640z"/>
    </svg>
    <output>{round===0 ? doors.map(d=><span key={d.name}>
      {d.name}关 · <b>{tick>=d.at?'v8 就绪':'装载中'}</b>{boosted&&tick<d.at&&' · 还差 '+(d.at-tick)+' 秒'}</span>) :
      round===1 ? '训练只收用 v8 写的答案' : '第 '+tick+' 秒取卷 · 训练版本 v'+currentVersion(tick)}</output>
  </div>;
}

function Clock({ticks, tick, change, highlight}) {
  return <div className="wg-clock" role="group" aria-label="拨动时钟">
    {ticks.map(t=><button key={t} type="button" className="wd-btn wg-tick" data-tick={t}
      aria-pressed={tick===t} onClick={()=>change(t)}>
      {t} 秒{highlight===t&&<small>同亮</small>}
    </button>)}
  </div>;
}

function Orders({decisions, choose, boosted}) {
  return <div className="wg-audit">
    {receipts.map(({id,actual})=><div key={id} className="wg-audit-row" role="group" aria-label={id+' 验印'}>
      <div><b>{id}</b> {actual===null?'回执未到':'实际 v'+actual}
        {boosted&&<em>{actual===null?'未证实':actual===8?'吻合':'差 1 版'}</em>}</div>
      {stamps.map(stamp=><button key={stamp} type="button" className="wd-btn" aria-pressed={decisions[id]===stamp}
        onClick={()=>choose(id,stamp)}>{stamp}</button>)}
    </div>)}
  </div>;
}

function Batch({tick, picked, toggle, boosted}) {
  return <div className="wg-parcels" role="group" aria-label="选择两份答卷">
    {parcels.map(parcel=>{
      const gap = age(parcel,tick);
      return <button type="button" key={parcel.id} className="wd-btn wg-parcel" aria-pressed={picked.includes(parcel.id)}
        onClick={()=>toggle(parcel.id)}>
        <b>{parcel.id} 号 · v{parcel.version}</b>
        <span>{parcel.ready} 秒{gap===null?'才到':'已到'}</span>
        {boosted&&<em>{gap===null?'待送达':'落后 '+gap+' 版'}</em>}
      </button>;
    })}
  </div>;
}

const missions = [
  ['第 3 秒来了一个任务。甲、乙两台机器都装好新模型才能接。点选最早能接单的时间。',
    '两座关口代表两台机器。新模型叫 v8（第 8 版）。甲在第 2 秒装好，乙在第 5 秒装好。'],
  ['云 17、18、19 是三个单号，都要求用第 8 版模型（v8）。看实际使用的版本，每行选一种处理办法。',
    '机器发回的记录叫回执。用对版本就收下，用错就隔离，不让它参加训练。没拿到回执先待查。'],
  ['换个规则。先选取卷时间，再点两份已送达的卷。两份都要跟训练用同一版，或只落后 1 版。',
    '训练每秒升一版。用取卷时的版本号减去答卷上的版本号，就知道落后几版。再点一次可取消。'],
];

export default function Gate({round, relics=[], onAttempt, resetFeedback}) {
  const [tick, setTick] = useState(round===0 ? 3 : 5);
  const [boosted, setBoosted] = useState(false);
  const [decisions, setDecisions] = useState({});
  const [picked, setPicked] = useState([]);
  function resolve() {
    const result = round===0 ? releaseResult(tick) : round===1 ? auditResult(decisions) : batchResult(tick,picked);
    onAttempt(...result);
  }
  function choose(id, stamp) {
    resetFeedback();
    setDecisions({...decisions,[id]:stamp});
  }
  function toggle(id) {
    resetFeedback();
    setPicked(picked.includes(id) ? picked.filter(k=>k!==id) : [...picked,id]);
  }
  return <div className="wd-gate">
    <p className="wd-question">{missions[round][0]}</p>
    <p className="wd-note">{missions[round][1]}</p>
    <Pass {...{tick,round,boosted}}/>
    {round===1?<Orders {...{decisions,choose,boosted}}/>:
      <Clock ticks={round===0?[3,4,5,6,7]:[5,6,7]} tick={tick} highlight={round===0&&boosted?opening:null}
        change={t=>{resetFeedback();setTick(t);}}/>}
    {round===2&&<Batch {...{tick,picked,toggle,boosted}}/>}
    <button type="button" className="wd-btn wd-primary" onClick={resolve}
      disabled={round===1?receipts.some(r=>!decisions[r.id]):round===2&&picked.length!==2}>
      {round===0?'第 '+tick+' 秒放行':round===1?'核验三单 · '+Object.keys(decisions).length+'/3':picked.length>2?'多选了，请取消一份':'送入训练 · '+picked.length+'/2 份'}
    </button>
    {relics.includes('kiln')&&<button type="button" className="wg-seal" aria-pressed={boosted} onClick={()=>setBoosted(!boosted)}>
      量炉印 · {boosted?'收起标记':round===0?'标出双关就绪时刻':'标出版本差'}
    </button>}
  </div>;
}
