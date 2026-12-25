import React, {useId, useState} from 'react';
import {
  scrolls, lotSize, validLots, original, tally, compare, gears, eligible, lockGear,
  pairs, allRuns, checkSetup, average, compareRuns, checkReport, reportText,
} from './peak.js';
import './peak.css';

// Paint from the distant peaks forward so the dragon disappears into the cloud bank.
function Summit({round}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <svg className="wp-summit" aria-hidden="true" viewBox="0 0 600 126" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id+'sky'} x2="0" y2="1">
          <stop stopColor="var(--wp-sky)"/><stop offset="1" stopColor="var(--wp-haze)"/>
        </linearGradient>
        <linearGradient id={id+'jade'} x2="0" y2="1">
          <stop stopColor="#fff8d5"/><stop offset=".6" stopColor="#d1eeeb"/><stop offset="1" stopColor="#84b8b8"/>
        </linearGradient>
        <radialGradient id={id+'sun'}>
          <stop stopColor="#fff9d4"/><stop offset=".5" stopColor="#fad381" stopOpacity=".75"/><stop offset="1" stopColor="#fad381" stopOpacity="0"/>
        </radialGradient>
        <g id={id+'pine'} fill="var(--wp-ink)">
          <path d="M0 0Q4 -14 -4 -32L1 -24 10 -30 2 -22 4 -14 12 -18 6 -11 2 0Z"/>
          <path d="M-19 -22Q-16 -28 -13 -27 -11 -36 1 -34L7 -30 -2 -26 -9 -25 -6 -22ZM3 -27Q6 -33 16 -30L21 -26ZM4 -17Q7 -23 16 -22L22 -17 9 -15ZM-21 -12Q-11 -21 -4 -18L1 -14 -12 -12Z"/>
        </g>
        <path id={id+'spine'} d="M252 65C309 -14 350 18 334 51S334 100 381 73Q434 42 469 66"/>
      </defs>
      <rect width="600" height="126" fill={'url(#'+id+'sky)'}/>
      <circle cx="170" cy="39" r="61" fill={'url(#'+id+'sun)'}/>
      <circle cx="170" cy="39" r="21" fill="var(--wp-sun)"/>
      <path fill="var(--wp-far)" d="M0 22L30 47 58 30 74 55 105 27 123 40 147 26 191 70 211 49 246 68 274 50 301 73 320 64 356 81 407 27 424 37 449 16 482 44 524 24 548 43 589 20 600 35V126H0Z"/>
      <path fill="var(--wp-haze)" d="M101 39L147 26 176 55 144 37 138 50 129 41ZM368 69L407 27 424 37 449 16 480 43 452 26 442 45 427 42 411 57 404 42Z"/>
      <path fill="var(--wp-rock)" d="M0 43L34 34 80 66 122 47 167 86 204 68 252 91 318 64 369 82 392 58 437 64 476 48 517 86 568 25 600 41V126H0Z"/>
      <path fill="var(--wp-far)" opacity=".65" d="M30 39L45 68 29 58 6 61ZM124 52L129 64 148 78 119 64 86 69ZM390 60L369 89 386 80 396 65ZM523 87L565 33 559 60 551 63 546 79Z"/>
      <path className="wp-drift" fill="var(--wp-haze)" opacity=".8" d="M-40 55Q-4 68 61 69T201 76L81 77Q202 96 325 78T600 59L623 126H-40Z"/>
      <g fill="var(--wp-ink)">
        <path d="M312 126L373 90 402 83 409 66 443 68 457 89 482 93 580 68 600 50V126Z"/>
        <path d="M404 70L411 64H444L450 70ZM406 50Q420 52 427 36 435 52 449 50L440 55H415ZM410 37Q424 35 427 24 431 35 445 37L437 40H417Z"/>
        <path fill="#ddae69" d="M415 54H440V65H415ZM420 40H435V47H420Z"/>
        <path stroke="var(--wp-ink)" strokeWidth="2.4" d="M415 53V66M421 53V66M427 53V66M433 53V66M439 53V66M421 40V47M427 40V47M434 40V47M427 21V28"/>
      </g>
      <use href={'#'+id+'pine'} transform="translate(398 87) scale(.7)"/>
      <use href={'#'+id+'pine'} transform="translate(457 94) scale(.5)"/>
      <path fill="var(--wp-rock)" d="M421 78L417 93 412 91 413 105 390 109 406 89ZM446 78L468 103 452 99 445 91 441 99Z"/>
      <g className="wp-dragon" strokeLinejoin="round">
        <path fill="#e3b571" d="M268 47L273 26 280 30 292 16 296 20 321 9 316 17 340 13 337 20 355 28 345 31 353 50 341 46Z"/>
        <path fill="#d2f2ee" stroke="#936e3f" d="M459 59Q474 76 500 60L490 61Q517 49 517 37 535 63 494 73L510 76Q475 85 454 67Z"/>
        <g fill="none" strokeLinecap="round">
          <use href={'#'+id+'spine'} stroke="#805e3c" strokeWidth="19"/>
          <use href={'#'+id+'spine'} stroke={'url(#'+id+'jade)'} strokeWidth="16"/>
          <use href={'#'+id+'spine'} stroke="#d6b476" strokeDasharray="1 7" strokeWidth="10" strokeLinecap="butt"/>
          <use href={'#'+id+'spine'} stroke="#fffbea" opacity=".75" strokeWidth="5" transform="translate(0 -4)"/>
        </g>
        <path stroke="#966b3c" fill="#d1eeeb" d="M303 31L306 44 314 50 296 59 297 63 291 61 283 66 286 60 281 59 289 55 293 56 305 49 297 34ZM371 79L388 82 383 91 389 97 379 94 378 98 374 93 369 97 369 90 378 89 381 85 367 84Z"/>
        <g stroke="#865b36" strokeWidth="1.35">
          <path fill="#e4ab62" d="M245 55L243 32 227 22 242 27 245 12 249 33 255 37 260 14 264 22 277 11 266 30 281 27 262 40 256 58Z"/>
          <path fill="#81aeac" d="M246 51Q262 38 284 43L270 49 292 52 268 59 282 66 261 69 268 84 241 71Z"/>
          <path fill="#fff6d9" d="M239 49L227 39 226 52 218 60 202 60 195 70 201 76 226 71 239 82 263 74 250 65 269 62 254 55 260 47Z"/>
          <path fill="#ad5741" d="M206 77L225 71 240 83 221 80 210 84Z"/>
          <path fill="#cde7df" d="M207 83Q224 77 236 84L230 91 215 86 207 87Z"/>
        </g>
        <path fill="#204540" d="M221 54L240 57Q230 65 221 54ZM199 66L207 63 205 67Z"/>
        <circle cx="229" cy="58" r="1.25" fill="#f8ba4d"/>
        <path stroke="#e9b455" strokeWidth="1.6" fill="none" d="M211 69Q183 44 152 67T93 54M224 80Q208 110 180 95T135 105"/>
      </g>
      <g className="wp-pearl">
        <circle cx="168" cy="85" r="28" fill={'url(#'+id+'sun)'}/>
        <circle cx="168" cy="85" r="8" fill="#ffdf82" stroke="#fff9cd" strokeWidth="2"/>
      </g>
      <path fill="var(--wp-haze)" d="M0 75Q10 104 108 108T246 99Q287 92 372 108T540 93L500 110 600 104V126H0Z"/>
      <path fill="var(--wp-ink)" d="M0 55L35 72 53 60 68 85 121 90 127 108 198 126H0ZM396 126L437 113 463 118 540 82 565 92 600 76V126Z"/>
      <path fill="var(--wp-rock)" d="M0 67L32 79 47 75 29 90 12 99 39 97 16 115 4 111 0 113ZM86 91L102 95 117 94 114 111 97 113 103 101 92 110ZM468 121L514 98 491 119 483 115 465 126Z"/>
      <path fill="var(--wp-haze)" opacity=".65" d="M0 107Q73 89 154 104L97 103Q55 120 0 116ZM408 103Q495 92 563 98L519 100 471 108Z"/>
      <use href={'#'+id+'pine'} transform="translate(63 97) scale(1.2)"/>
      <use href={'#'+id+'pine'} transform="translate(106 98) scale(.56)"/>
      <use href={'#'+id+'pine'} transform="translate(533 102) scale(.83)"/>
      <use href={'#'+id+'pine'} transform="translate(552 97) scale(1.2)"/>
      <g stroke="#93662f" fill="none">
        <path d="M241 109H359"/>
        {[0,1,2,3].map(i=><path key={i} transform={'translate('+(252+i*32)+' 109)'} fill={i<=round?'#ffe481':'var(--wp-haze)'} d="M-6 0L0 -6 6 0 0 6Z"/>)}
      </g>
    </svg>
  );
}

function Filter({relics, onAttempt, resetFeedback}) {
  const [kept, set] = useState(()=>scrolls.map(()=>true));
  const fresh = tally(kept);
  const update = next => { resetFeedback(); set(next); };
  return <>
    <p className="wd-question">新版系统只收第 8 版模型（v8）的答案。先点掉过期的 v7，再选出每秒可用答案更多的系统。</p>
    <div className="wp-board">
      <p className="wd-note">旧版 100 份都能用。新版 120 份，每格 {lotSize} 份。再次点选就能放回。</p>
      <div className="wp-lots">
        {scrolls.map((v,i)=><button type="button" key={i} className="wp-lot" aria-pressed={kept[i]}
          aria-label={'第'+(i+1)+'卷 v'+v} onClick={()=>update(kept.map((on,j)=>i===j?!on:on))}>
          <b>v{v}</b><span>{kept[i]?'保留':'移除'}</span>
        </button>)}
      </div>
      <div aria-live="polite">
        {[original, fresh].map((row,i)=><div className="wp-gauge" key={i}>
          <span>{i?'新版':'旧版'}　{row.used} ÷ {row.seconds} 秒</span>
          <i><i style={{width:row.speed/7.5*100+'%'}}/></i>
          <strong>{row.speed} 份/秒</strong>
        </div>)}
      </div>
    </div>
    <div className="wd-actions">
      {relics.includes('mill')&&<button type="button" className="wd-btn wp-sieve" onClick={()=>update(validLots)}>疏流印 · 筛过期卷</button>}
      <button type="button" className="wd-btn" onClick={()=>onAttempt(...compare(kept,'old'))}>旧版更快</button>
      <button type="button" className="wd-btn" onClick={()=>onAttempt(...compare(kept,'new'))}>新版更快</button>
    </div>
  </>;
}

function Tune({relics, onAttempt, resetFeedback}) {
  const [selected, select] = useState(null);
  const [seen, record] = useState([]);
  const [assist, mark] = useState(false);
  function run(n) {
    resetFeedback();
    select(n);
    if (!seen.includes(n)) record([...seen,n]);
  }
  const reading = selected && gears[selected-1];
  return <>
    <p className="wd-question">四个档位都点一次。排除过期率超过 10% 的档，再点剩下每秒可用份数最多的那一档。</p>
    <div className="wp-board">
      <div className="wp-gears">
        {gears.map((row,i)=>{
          const tried = seen.includes(i+1);
          return <button type="button" className="wp-gear" key={i} onClick={()=>run(i+1)}
            aria-pressed={selected===i+1} data-warn={assist && tried && !eligible(row)}>
            <b>并发 {i+1}</b>
            <i><i style={{height:tried?row.speed/7*100+'%':0}}/></i>
            <strong>{tried?row.speed+' 份/秒':'点此试跑'}</strong>
            <small>{tried?(assist && !eligible(row)?'超标':(row.loss*100).toFixed(1)+'%'):'待测'}</small>
          </button>;
        })}
      </div>
      <p className="wd-note" aria-live="polite">{reading ?
        '生成 '+reading.made+' 份，过期 '+reading.rejected+' 份，过期率 '+(reading.loss*100).toFixed(1)+'%。剩 '+reading.used+' 份可用。':
        '并发 2 表示同时做 2 份。每档模拟 20 秒。百分比是过期份数占总数的比例。'}</p>
    </div>
    <div className="wd-actions">
      {relics.includes('mill')&&<button type="button" className="wd-btn" aria-pressed={assist} onClick={()=>mark(!assist)}>疏流印 · 标超限</button>}
      <button type="button" className="wd-btn wd-primary" disabled={seen.length<gears.length} onClick={()=>onAttempt(...lockGear(seen,selected))}>确认档位 · 已试 {seen.length}/4</button>
    </div>
  </>;
}

function Ledger({selected, toggle}) {
  const Row = toggle?'button':'div';
  return <div className="wp-board wp-ledger">
    <div><span>每秒可用</span><b>原并发 2</b><b>新并发 3</b></div>
    {pairs.map(([a,b],i)=>{
      const active = selected.includes(i);
      const show = active || toggle;
      return <Row key={i} {...(toggle?{type:'button', className:'wp-entry','aria-pressed':active,onClick:()=>toggle(i)}:{})}>
        <span>{toggle&&(active?'✓ ':'＋ ')}第 {i+1} 组</span>
        <span>{show?a.speed.toFixed(2):'—'}</span>
        <span>{show?b.speed.toFixed(2):'—'}</span>
      </Row>;
    })}
    <div aria-live="polite"><b>平均速度</b>{[0,1].map(column=><strong key={column}>
      {average(selected,column)?.toFixed(2)??'—'}
    </strong>)}</div>
  </div>;
}

function Repeat({relics, onAttempt, resetFeedback}) {
  const [machine, select] = useState(2);
  const [dataset, choose] = useState('乙');
  const [count, replay] = useState(0);
  function run() {
    const error = checkSetup(machine, dataset);
    if (error) return onAttempt(false,error);
    resetFeedback();
    replay(count+1);
  }
  return <>
    <p className="wd-question">原方案用一号机做甲题集，同时做 2 份。新方案同时做 3 份。选好机器和题集，测三次再比平均速度。</p>
    {!count?<div className="wp-setup">
      <div role="group" aria-label="新方案机器">
        {[1,2].map(n=><button key={n} type="button" aria-pressed={machine===n}
          onClick={()=>{resetFeedback();select(n);}}>{n===1?'一':'二'}号机</button>)}
      </div>
      <div role="group" aria-label="新方案题集">
        {['甲','乙'].map(label=><button key={label} type="button" aria-pressed={dataset===label}
          onClick={()=>{resetFeedback();choose(label);}}>{label}题集</button>)}
      </div>
    </div>:<Ledger selected={allRuns.slice(0,count)}/>}
    <p className="wd-note">每组两种方案各测 20 秒。除同时做的份数（并发数）外，其他条件保持一致。</p>
    <div className="wd-actions">
      {relics.includes('bamboo') && !count && <button type="button" className="wd-btn wp-sync"
        onClick={()=>{resetFeedback();select(1);choose('甲');}}>查账印 · 对齐设置</button>}
      {count<pairs.length?<button type="button" className="wd-btn wd-primary wp-run" onClick={run}>测试第 {count+1} 组</button>:
        [2,3].map(n=><button key={n} type="button" className="wd-btn" onClick={()=>onAttempt(...compareRuns(n))}>并发 {n} 均值更高</button>)}
    </div>
  </>;
}

function Record({relics, onAttempt, resetFeedback}) {
  const [selected, include] = useState([]);
  const [rollback, choose] = useState(null);
  function update(next) { resetFeedback(); include(next); }
  return <>
    <p className="wd-question">每行是一次对比。点选要交给白龙复查的记录。新方案出问题时，要调回原来同时做几份？</p>
    <Ledger selected={selected} toggle={i=>update(selected.includes(i)?selected.filter(j=>j!==i):[...selected,i])}/>
    <div className="wp-rollback" role="group" aria-label="回退到原并发数">
      <b>回退到</b>{[1,2,3,4].map(n=><button type="button" key={n} aria-pressed={rollback===n}
        onClick={()=>{resetFeedback();choose(n);}}>{n}</button>)}
    </div>
    <div className="wd-actions">
      {relics.includes('bamboo')&&<button type="button" className="wd-btn wp-restore" onClick={()=>update(allRuns)}>查账印 · 收齐记录</button>}
      <button type="button" className="wd-btn wd-primary" disabled={!selected.length || rollback===null} onClick={()=>onAttempt(...checkReport(selected,rollback))}>提交报告</button>
    </div>
  </>;
}

// The same fixed scenario and all three raw pairs are required to win. Rebuild
// the report from that data so a returning learner can still download it.
export function PeakReport() {
  const text = reportText();
  return <div className="wp-report">
    <a className="wp-download" download="ai-infra-wendao-模拟复验卷.txt"
      href={'data:text/plain;charset=utf-8,'+encodeURIComponent(text)}>下载模拟复验卷 ↓</a>
    <details><summary>展开复验卷</summary><pre>{text}</pre></details>
  </div>;
}

const scenes = [Filter, Tune, Repeat, Record];
export default function Peak({round, relics=[], onAttempt, resetFeedback}) {
  const Scene = scenes[round];
  return <div className="wp-peak">
    <div className="wp-view wd-diagram">
      <Summit round={round}/><span>模拟回放</span>
    </div>
    <Scene key={round} {...{relics,onAttempt,resetFeedback}}/>
  </div>;
}
