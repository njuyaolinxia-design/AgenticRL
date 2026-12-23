import React, {useId, useState} from 'react';
import {ledger, locate, assets, rebuild, actions, orders, dispatch} from './bamboo.js';
import './bamboo.css';

function Grove({lights}) {
  const uid = useId().replace(/[^a-z0-9-]/gi, '');
  return <svg className="wb-grove" viewBox="0 0 560 128" aria-hidden="true">
    <defs>
      <linearGradient id={uid+'fog'} x2="0" y2="1">
        <stop stopColor="var(--wb-air)"/><stop offset=".65" stopColor="var(--wb-haze)"/>
        <stop offset="1" stopColor="var(--wb-ground)"/>
      </linearGradient>
      <linearGradient id={uid+'cane'}>
        <stop stopColor="#10382f"/><stop offset=".65" stopColor="#56835a"/><stop offset="1" stopColor="#1f4d39"/>
      </linearGradient>
      <g id={uid+'reed'}>
        <path d="M-5 128Q-6 74-2-16H5Q1 56 6 128Z" fill={'url(#'+uid+'cane)'}/>
        <path d="M-5 21l10 1m-11 36h10m-9 43 11-1" stroke="#a8bc7a" strokeWidth="2"/>
        <path d="M0 57Q13 43 25 42T60 36M2 34Q-9 22-20 18" fill="none" stroke="#214d3b" strokeWidth="2"/>
        <g className="wb-leaves" fill="#285642">
          <path d="M17 43Q20 25 34 19Q31 32 17 43M22 43Q36 38 42 18Q22 34 22 43M26 43Q37 58 32 73Q24 61 26 43M35 42Q51 48 52 62Q39 55 35 42M39 41Q56 40 63 52Q48 51 39 41M47 40Q58 28 76 30Q61 39 47 40"/>
          <path d="M-5 26Q-19 19-21 4Q-9 9-5 26M-12 23Q-19 39-32 40Q-23 26-12 23M-18 20Q-39 26-49 17Q-30 14-18 20"/>
        </g>
      </g>
    </defs>
    <path d="M0 0H560V128H0Z" fill={'url(#'+uid+'fog)'}/>
    <circle cx="329" cy="33" r="22" fill="#fff1cd" opacity=".9"/>
    <path d="M0 28 41 42 127 19 171 37 196 41 272 73 335 65 415 24 511 40 560 18V94H0Z"
      fill="var(--wb-ground)" opacity=".32"/>
    {[0,1].map(side=><g key={side} transform={side?'translate(560) scale(-1 1)':undefined}>
      {[22,60,99,113,163,179,196].map((x,i)=>
        <use key={x} href={'#'+uid+'reed'} transform={'translate('+x+' 0) skewX('+(i%2?4:-7)+') scale(.65 1)'} opacity={.27-(i%3)*.055}/>)}
      <path d="M0 75Q128 61 269 94L181 128H0Z" fill="var(--wb-ground)"/>
      <path d="M0 86Q134 73 258 98L197 128H0Z" fill="#25483b"/>
      <use href={'#'+uid+'reed'} transform="translate(51 -17) scale(1.14)"/>
      <use href={'#'+uid+'reed'} transform="translate(98 -3) skewX(-5)"/>
      <use href={'#'+uid+'reed'} transform="translate(6 -4) skewX(7) scale(1.4)"/>
      <path d="M0 101Q92 93 176 127H0Z" fill="#1a352b"/>
    </g>)}
    <path d="M256 89H302L332 106 368 110 388 117 416 128H152L168 117 199 110 222 106Z" fill="var(--wb-path)"/>
    <path d="M248 92h65m-82 8h92m-113 7h136m-166 9h205m-224 10h245" stroke="#425145" strokeWidth="3"/>
    <g transform="translate(280 96)">
      <path d="M-68 0v-55h9V0m118 0v-55h9V0M-78-57H78v8H-78Z" fill="#703426"/>
      <path d="M-72-42H72m-72 0v-19" stroke="#864634" strokeWidth="4"/>
      <path d="M-95-70Q-75-53-34-67L0-80 34-67Q75-53 95-70L75-54H-75Z" fill="#203932"/>
      <path d="M-95-70Q-75-53-34-67L0-80 34-67Q75-53 95-70M0-80v-8" stroke="#be9d60" fill="none" strokeWidth="3"/>
      {lights.map((lit,i)=><g transform={'translate('+((i-1)*39)+' -25)'} key={i}>
        <path d="M0-17v6m0 23v8" stroke="#804030" strokeWidth="2"/>
        {lit && <circle r="17" fill="#fff2a8" opacity=".24"/>}
        <ellipse rx="10" ry="12" fill={lit?'#f1a34d':'#63705a'} stroke={lit?'#ffe9a4':'#c3c6a7'}/>
        <ellipse rx="5" ry="12" stroke={lit?'#ffd878':'#8e987a'} fill="none"/>
        <path d="M-5-12H5M-5 12H5" stroke="#593a27" strokeWidth="3"/>
      </g>)}
    </g>
    <g transform="translate(421 101)" fill="#6e9a52" stroke="#173923" strokeWidth="2">
      <path d="M36-4Q2-16-3 0Q-11 11 19 9Q51 7 44-7Q38-17 32-21Q31-13 36-4Z"/>
      <path d="M18-2C-4 2 22 16 24-5S-6-26 13-42L1-42C-14-21 5-24 11-6Q15 1 18-2Z"/>
      <path d="M8-46Q27-54 28-39Q18-31 5-37Q-2-42 8-46Z"/>
      <path d="M27-38L35-35l6 3m-6-3h8" stroke="#ef7d53" fill="none"/>
      <circle cx="18" cy="-42" r="3" fill="#fed874"/>
    </g>
    {[24,147,320,478].map((x,i)=><path key={x} className="wb-falling" fill="#98ac66" d={'M'+x+' 3q10 0 13 9q-10-2-13-9'}
      style={{animationDelay:-i*1.7+'s'}}/>)}
  </svg>;
}

function Search({aided, onAttempt, resetFeedback}) {
  const [entry, set] = useState(null);
  const [copy, showCopy] = useState(false);
  function choose(record) {
    resetFeedback();
    showCopy(false);
    set(record);
  }
  function retrieve(rewrite) {
    showCopy(rewrite);
    onAttempt(...locate(entry.id, rewrite));
  }
  return <>
    <p className="wd-question">你让程序记一笔账，编号是「竹 17」。一直没收到回信。先点编号查原账，再决定下一步。</p>
    <div className="wd-diagram wb-board">
      <Grove lights={ledger.map(r=>r===entry)}/>
      <div className="wb-ledger">{ledger.map(record=>
        <button type="button" className="wb-slip" key={record.id} aria-pressed={entry===record}
          data-aid={aided && record.id===17} onClick={()=>choose(record)}>
          竹 {record.id}
        </button>)}</div>
      <div className="wb-readout" role="status">
        {entry ? '竹 '+entry.id+(entry.receipt?' · 已入账 · 回执 '+entry.receipt:' · 原账暂时无法查证') : '点编号查账'}
        {copy && <b>预演 · 竹 17 多出一笔！</b>}
      </div>
    </div>
    <p className="wd-note">原账在另一台机器上。记账成功会留下凭据，叫回执。重复提交会记两笔。</p>
    <div className="wd-actions">
      <button type="button" className="wd-btn" disabled={!entry} onClick={()=>retrieve(true)}>重写一行</button>
      <button type="button" className="wd-btn wd-primary" disabled={!entry} onClick={()=>retrieve(false)}>取回回执</button>
    </div>
  </>;
}

function Reset({aided, onAttempt, resetFeedback}) {
  const [cleared, set] = useState([]);
  const [done, finish] = useState(false);
  function toggle(i) {
    resetFeedback();
    set(cleared.includes(i) ? cleared.filter(n=>n!==i) : [...cleared,i]);
  }
  function run() {
    const result = rebuild(cleared);
    finish(result[0]);
    onAttempt(...result);
  }
  return <>
    <p className="wd-question">这次，编号 18 的操作没收到回信。要把临时工作间整个换掉，哪些东西会被清掉？全部点出来。</p>
    <div className="wd-diagram wb-board">
      <Grove lights={assets.map((asset,i)=>!cleared.includes(i))}/>
      <div className="wb-assets">{assets.map((asset,i)=>
        <button type="button" className="wb-asset" key={asset.name} aria-pressed={cleared.includes(i)}
          data-aid={aided && !asset.local} onClick={()=>toggle(i)}>
          <b>{asset.name}</b>
          {aided && <small>{asset.local?'箱内':'箱外'}</small>}
          <span>{cleared.includes(i)?(done?'已清理':'将清理'):'保留'}</span>
        </button>)}</div>
    </div>
    <p className="wd-note">这种临时工作间叫沙箱。重建时，里面的文件会被删除，运行的程序会停止。再点一次能取消。</p>
    <button type="button" className="wd-btn wd-primary" disabled={!cleared.length} onClick={run}>模拟重建</button>
  </>;
}

function Send({aided, onAttempt, resetFeedback}) {
  const [routes, set] = useState([]);
  function pick(i, choice) {
    resetFeedback();
    const next = [...routes];
    next[i] = choice;
    set(next);
  }
  return <>
    <p className="wd-question">有三笔记账任务。看清每笔的状态，每行选一个处理办法。</p>
    <div className="wd-diagram wb-board">
      <Grove lights={orders.map((_,i)=>Boolean(routes[i]))}/>
      {orders.map(({id,status},i)=>
        <div className="wb-order" role="group" aria-label={'竹 '+id+'，'+status} key={id} data-aid={aided && id===18}>
          <span>竹 {id} · {status}</span>
          <div>{actions.map(action=>
            <button key={action} type="button" className="wd-btn" aria-pressed={routes[i]===action}
              onClick={()=>pick(i,action)}>{action}</button>)}</div>
        </div>)}
    </div>
    <p className="wd-note">复用是拿回已有凭据，隔离是先暂停查证，重试是按原编号再发。竹 19 的工具能防止同一编号重复入账。</p>
    {aided && <p className="wb-help">明辨印标出证据不足的急令。隔离后先查清原账。</p>}
    <button type="button" className="wd-btn wd-primary" disabled={!orders.every((_,i)=>routes[i])}
      onClick={()=>onAttempt(...dispatch(routes))}>核对三笔</button>
  </>;
}

const rounds = [Search, Reset, Send];
export default function Bamboo({round, onAttempt, resetFeedback, relics = []}) {
  const [aided, set] = useState(false);
  const Trial = rounds[round];
  return <div className="wd-bamboo">
    <Trial {...{onAttempt,resetFeedback,aided}}/>
    {relics.includes('lake') && <button type="button" className="wb-seal" aria-pressed={aided} onClick={()=>set(!aided)}>
      明辨印 · {['定位竹简','分内外','查缺失'][round]} {aided?'−':'+'}
    </button>}
  </div>;
}
