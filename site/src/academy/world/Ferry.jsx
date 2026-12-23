import React, {useId, useState} from 'react';
import {checkLogbook, crossings, logbook, tags, testLog} from './ferry.js';
import './ferry.css';

function Koi() {
  return <g className="wd-ferry-koi">
    <ellipse rx="33" ry="8" fill="none" stroke="#fff4d3" strokeWidth="2.5" opacity=".65"/>
    <path d="M-7-3Q-24-21-27-8L-36-1q11-6 17 6l11 4Z" fill="#b44226"/>
    <path d="M-12 5Q-2-14 13-13Q36-9 18-2Q7 4-12 5" fill="#fff1cc"/>
    <path d="M8-12q9-3 14 3l-6 6-6-2Zm-20 15 10-13 6 2-2 8-8 3Z" fill="#db5425"/>
    <path d="M3-8q-9-13-15-6l11 6M3-1Q6 12-4 7L-3 1" fill="#f19147"/>
    <circle cx="17" cy="-8" r="1.6" fill="#312a1f"/>
  </g>;
}

function Proof({seal, label, children}) {
  if (!seal) return null;
  return <div className="wd-ferry-proof">
    <button type="button" className="wd-ferry-seal" aria-expanded={seal.active} onClick={seal.toggle}>
      求证印 · {label} {seal.active?'−':'+'}
    </button>
    {seal.active && <div role="status">{children}</div>}
  </div>;
}

function River({step, miss, aided}) {
  const id = useId().replace(/:/g, '');
  const [x, y] = crossings[step].position;
  const [dx, dy] = miss ? miss.target : [x, y];
  return <svg className="wd-ferry-river" viewBox="0 0 640 272" aria-hidden="true">
    <defs>
      <linearGradient id={id+'-sky'} x2="0" y2="1">
        <stop stopColor="var(--wd-ferry-sky)"/><stop offset="1" stopColor="var(--wd-ferry-haze)"/>
      </linearGradient>
      <linearGradient id={id+'-water'} x2="0" y2="1">
        <stop stopColor="var(--wd-ferry-haze)"/><stop offset=".45" stopColor="var(--wd-ferry-water)"/>
        <stop offset="1" stopColor="var(--wd-ferry-deep)"/>
      </linearGradient>
      <g id={id+'-pine'}>
        <path d="M0 4Q-4-8 4-15T5-39M-1-11-20-19M6-22 20-29" fill="none" stroke="currentColor" strokeWidth="3.5"/>
        <path d="M-32-19q1-5 8-5 6-10 14-2l8 6Zm36-8q6-1 7-6l5 1q1-7 7-2 6-2 8 6ZM-11-35q2-7 7-5 6-11 13-3 6-3 11 6Z" fill="currentColor"/>
      </g>
    </defs>
    <rect width="640" height="91" fill={'url(#'+id+'-sky)'}/>
    <circle cx="212" cy="36" r="21" fill="var(--wd-ferry-sun)"/>
    <path fill="#679487" opacity=".43" d="M0 30 21 12 35 20 52 30 65 37 94 12 107 10 119 16 146 49 161 36 174 37 211 65 240 45 254 44 277 14 294 5 310 20 338 59 362 41 375 45 395 20 406 19 415 14 451 54 474 42 487 49 523 11 548 6 589 44 640 19V84H0Z"/>
    <path fill="#366c65" opacity=".57" d="M0 9 35 40 62 22 103 58 122 46 147 65 165 56 193 70 242 52 295 73H356L413 47 448 69 519 43 531 30 544 47 606 8 640 25V86H0Z"/>
    <path className="wd-ferry-cloud" fill="var(--wd-ferry-haze)" opacity=".64" d="M-25 47Q49 27 76 40T214 48Q173 55 152 51T-25 57ZM371 48Q444 38 482 41T669 27L550 46Q532 51 371 48"/>
    <path fill="none" stroke="var(--wd-ferry-birds)" strokeWidth="2" d="M147 15q9-1 14 6 2-8 13-12m-6 18q7 0 11 4 3-6 8-6"/>
    <path fill={'url(#'+id+'-water)'} d="M0 75H640V272H0Z"/>
    <path fill="none" stroke="#fff6d6" strokeLinecap="round" opacity=".53" strokeWidth="2" d="M84 82h112m15 0h47M120 91h122m-66 11h28m9 0h15m-9 15h20m-44 87h34m15-9h14m-175 30h79m173-21h12m68 40h18m7 0h57m-4-43h57m-34 8h20m-133-81h24m-18-11h45M356 86h50m112-7h11"/>

    {/* Distant pavilion and landing. */}
    <path d="M200 77Q272 72 275 61H362Q384 74 421 77Z" fill="#324d44"/>
    <g color="#28504a">
      <use href={'#'+id+'-pine'} transform="translate(270 68) scale(.68)"/>
      <use href={'#'+id+'-pine'} transform="translate(371 68) scale(-.73 .73)"/>
    </g>
    <path d="M298 65V43m44 0v22M309 43v20m22-20v20" stroke="#8e4935" strokeWidth="5"/>
    <path d="M273 33Q297 40 320 12Q338 38 367 33L350 45H289Z" fill="#203b36"/>
    <path d="M278 34Q298 39 320 14Q341 39 363 34M296 39H344M290 63H349" fill="none" stroke="#af8d54" strokeWidth="3"/>
    <path d="M301 64H342L349 87H292Z" fill="#744930"/>
    <path d="M301 67h41m-43 5h45m-47 6h48m-50 6h52" stroke="#d8b075" strokeWidth="3"/>
    <path d="M293 80v11m55-11v11" stroke="#3d3d31" strokeWidth="5"/>
    <path d="M290 44v11m60-11v11" stroke="#be4d2c" strokeWidth="7"/>
    <path d="M290 52v3m60-3v3" stroke="#f7bb59" strokeWidth="5"/>

    {/* A fishing net, the sandbar and the two cliffs. */}
    <path d="M416 66v33m93-37v35" stroke="#544b36" strokeWidth="5"/>
    <path d="M416 71q49 13 93-2l-1 23q-50 11-91 1Z" fill="#826d46" opacity=".58"/>
    <path d="M416 71q49 13 93-2m-93 14q49 13 93-2M425 75l19 22 18-19 19 17 21-24m-3 20-16-16-19 22-20-20-17 18" stroke="#776446" strokeWidth="2" fill="none"/>
    <path d="M0 126q112-29 208 24-102 23-208 11Z" fill="#d5b985"/>
    <path d="M5 148q86-19 183 2m-92 3 26-3m11 8 53-5" fill="none" stroke="#fff2c6" strokeWidth="3"/>
    <path d="M0 20q29 12 58 59L75 74l14 26 47 32H0ZM640 0l-31 16-31 52-16 9-21 36 51 9 11 30 37 15Z" fill="#2b524c"/>
    <path d="M0 31q51 64 52 91l-18-9-34 1ZM640 38l-20 35-15-4-13 32-30 13 46 3 32 45Z" fill="#193f3a"/>
    <g color="#21453d">
      <use href={'#'+id+'-pine'} transform="translate(597 72) scale(-1.6 1.6)"/>
      <use href={'#'+id+'-pine'} transform="translate(60 100) scale(1.44)"/>
    </g>
    <path d="M105 139q3-12-6-25l11 18q8-26 14-27l-10 28 16-14-13 20Zm30 6 8-18-2 14 13-10-8 14Z" fill="#4b6847"/>
    <path d="M255 153l24-22 10 1 19-24 13 3 8-6 19 27 15-3 20 25q-66 11-128-1" fill="#244542"/>
    <path d="M255 153l24-22 10 1-16 19Zm26 1 27-46 13 3-18 38 7-22-16 28Zm45-33 3-16 19 27-9-3-15 15Zm19 31 18-23-5 17Z" fill="#729284"/>
    <path d="M252 153q65 12 134 1m-112 9h38m19 1h37" fill="none" stroke="#fff7df" strokeWidth="3"/>
    <path d="M0 216l61 12 36 29 32-1 36 16H0ZM640 203l-68 34-8 15-75 20h151Z" fill="#1c423f"/>
    <g color="#163f39">
      <use href={'#'+id+'-pine'} transform="translate(41 235) scale(2.15 1.68)"/>
      <use href={'#'+id+'-pine'} transform="translate(608 228) scale(-2 1.77)"/>
    </g>

    {aided && crossings[step].choices?.map(({text, target:[tx,ty], miss:blocked})=>
      blocked ? <g key={text} transform={'translate('+tx+' '+ty+')'}>
        <circle r="16" fill="#8a3124" stroke="#ffeac2" strokeWidth="2"/>
        <path d="M-7-7 7 7M-7 7 7-7" stroke="#fff6df" strokeWidth="4" strokeLinecap="round"/>
      </g> : <g key={text} fill="none" stroke="#fff1a1">
        <path d={'M'+x+' '+y+'L'+tx+' '+ty} strokeDasharray="8 7" strokeWidth="5"/>
        <circle cx={tx} cy={ty} r="17" strokeWidth="5"/>
      </g>)}
    {step > 0 && <path d={step === 1 ? 'M320 226Q403 199 465 153' : 'M320 226Q403 199 465 153Q413 107 320 90'}
      stroke="#fff3bc" strokeDasharray="3 10" strokeLinecap="round" strokeWidth="4" fill="none"/>}
    <g transform={['translate(433 156)', 'translate(368 103) scale(-1 1)', 'translate(260 99)'][step]}>
      <Koi/>
    </g>
    <g className="wd-ferry-sail" style={{transform: 'translate('+x+'px,'+y+'px)'}}>
      <g key={miss?.number} className={miss && 'wd-ferry-bump'}
        style={{'--wd-ferry-dx': (dx-x)*.8+'px', '--wd-ferry-dy': (dy-y)*.8+'px'}}>
        <g transform={'scale('+(step ? '-1' : '1')+' 1)'}>
          <g className="wd-ferry-boat" strokeLinecap="round" strokeLinejoin="round">
            <ellipse rx="54" ry="8" fill="#143d34" opacity=".38"/>
            <path d="M-38-12v-12q1-16 36-11 12 0 12 20Z" fill="#b43c22"/>
            <path d="M-36-25q8-16 32-10Q6-35 8-24M-27-31l1 16m13-20 1 21" fill="none" stroke="#ffc475" strokeWidth="2"/>
            <path d="M-11-12v-10q3-21 16-7l7 16Z" fill="#572d20"/>
            <path d="M-60-22q49 15 118-2L40-2Q5 7-43-3Z" fill="#322c22"/>
            <path d="M-55-18q48 14 109-2M-40-5H28" stroke="#f6c478" strokeWidth="3" fill="none"/>
            <path d="M16-15l7-16 9-2 5 17Z" fill="#102e2b"/>
            <path d="M15-30l11-11 14 9Z" fill="#e9bb71"/>
            <path d="M22-22 40-28M47-37 27 9" stroke="#604226" strokeWidth="3"/>
            <path d="M-63 0q15 5 40 6m-11 7h24m42-9 15-3m-19 9h12" stroke="#fff5cf" strokeWidth="2.5" fill="none"/>
          </g>
        </g>
      </g>
    </g>
  </svg>;
}

function Sail({onAttempt, resetFeedback, seal}) {
  const [step, setStep] = useState(0);
  const [miss, setMiss] = useState(null);
  const {choices, clue} = crossings[step];
  function steer(choice) {
    if (choice.miss) {
      setMiss(last => ({number: (last?.number || 0) + 1, target: choice.target}));
      onAttempt(false, choice.miss + ' 这一桨得 −1 分，回到原地再试。');
      return;
    }
    setMiss(null);
    setStep(step + 1);
    if (step === 0) resetFeedback?.();
    else onAttempt(true, '第一桨绕过礁石得 0 分，第二桨靠岸得 1 分。每桨都有自己的奖励，0 分也要记。');
  }
  return <div className="wd-ferry">
    <div className="wd-question" aria-live="polite">{clue}</div>
    <div className="wd-diagram wd-ferry-scene">
      <River step={step} miss={miss} aided={seal?.active}/>
      <span className="wd-ferry-badge">{['跟着锦鲤过江', '绕礁成功 · 0 分', '抵达渡口 · +1 分'][step]}</span>
    </div>
    <Proof seal={seal} label="探水路">
      {['浅滩和礁石已标红。跟着金线，先去右边的深水区。','前面有网，右侧是山壁。金线通向左前方的渡口。','两桨都已记录。沿着航迹，可以回看每次选路。'][step]}
    </Proof>
    {choices && <div className="wd-actions wd-ferry-helm">
      {choices.map((choice, i) => <button key={i} type="button" className="wd-btn" onClick={() => steer(choice)}>
        <span aria-hidden="true">{['↖', '↑', '↗'][i]}</span>{choice.text}
      </button>)}
    </div>}
    <div className="wd-note">点方向，带船去对岸的亭子。撞上障碍 −1 分，绕过礁石 0 分，靠岸 +1 分。</div>
  </div>;
}

function Logbook({onAttempt, resetFeedback, seal}) {
  const [labels, setLabels] = useState(() => logbook.map(() => ''));
  const [retry, setRetry] = useState(null);
  function label(row, tag) {
    setRetry(null);
    setLabels(labels.map((old, i) => i === row ? tag : old));
    resetFeedback?.();
  }
  function check() {
    const result = checkLogbook(labels);
    setRetry(result.retry);
    onAttempt(result.ok, result.feedback);
  }
  const count = labels.filter(Boolean).length;
  return <div className="wd-ferry">
    <div className="wd-question">回看绕过礁石的那一桨。下面三行记录，每行选一类。</div>
    <div className="wd-note">看到什么叫观察，决定怎么划叫动作，这一桨得几分叫奖励。选错可以改。</div>
    <Proof seal={seal} label="看一条记录">
      你选了「向右绕行」，这是你做的动作。试着给剩下两条分类。
    </Proof>
    <div className="wd-ferry-book">
      {logbook.map(({text}, i) => <div key={text} role="group" aria-label={text} data-retry={retry===i} className="wd-ferry-row">
        <strong>{text}{retry===i&&<small>改这一行</small>}</strong>
        {tags.map(tag => <button key={tag} className="wd-btn" type="button"
          data-proof={seal?.active && tag === '动作' && logbook[i].tag === tag}
          aria-pressed={labels[i] === tag} onClick={() => label(i, tag)}>{tag}</button>)}
      </div>)}
    </div>
    <div className="wd-actions">
      <button className="wd-btn wd-primary" type="button" disabled={count !== logbook.length} onClick={check}>核对分类</button>
      <span className="wd-note" aria-live="polite">已选 {count} / {logbook.length}</span>
    </div>
  </div>;
}

function TestRun({onAttempt, seal}) {
  const [selected, select] = useState(null);
  return <div className="wd-ferry">
    <div className="wd-question">AI 写完加法程序，请工具试算。哪条是工具告诉 AI 的新情况？</div>
    <div className="wd-note">add(2, 3) 表示算 2 + 3。AI 把加号写成了减号。先试两道题，交卷后才打分。</div>
    <div className="wd-ferry-console">
      <code>add(2, 3)</code><span>应得 5</span><b>实际 −1</b>
      <code>add(1, 1)</code><span>应得 2</span><b>实际 0</b>
    </div>
    <Proof seal={seal} label="追查回信">
      两次测试都没得到期望值。工具把错误数回报给 AI，印记已标出这条回信。此时还没交卷。
    </Proof>
    <div className="wd-ferry-test">
      {testLog.map(({text, ok, feedback}, i) => <button type="button" key={text}
        data-proof={seal?.active && ok} className="wd-btn" aria-pressed={selected === i}
        onClick={() => {select(i); onAttempt(ok, feedback);}}>
        <span aria-hidden="true">0{i+1}</span>{text}
      </button>)}
    </div>
  </div>;
}

export default function Ferry({round, onAttempt, resetFeedback, relics = []}) {
  const [active, set] = useState(false);
  const seal = relics.includes('peak') && {active, toggle:()=>set(!active)};
  const Trial = [Sail, Logbook, TestRun][round];
  return <Trial onAttempt={onAttempt} resetFeedback={resetFeedback} seal={seal}/>;
}
