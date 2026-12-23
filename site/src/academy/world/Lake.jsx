import React, {useId, useState} from 'react';
import {
  scripts, receipts, forged, finalScores, inspect, original, version, recheck,
  deviations, balance, signed,
} from './lake.js';
import './lake.css';

// The four lotus lights on the lake follow the four answer sheets. In the
// last round only, the horizontal line is the learner's proposed baseline.
function LakeView({values, center}) {
  const uid = useId().replace(/[^a-z0-9-]/gi, '');
  const y = score => 124 - 35 * score;
  return <svg className="wl-view" viewBox="0 0 560 146" aria-hidden="true">
    <defs>
      <linearGradient id={uid+'mist'} x2="0" y2="1">
        <stop stopColor="var(--wl-sky)"/><stop offset="1" stopColor="var(--wl-silk)"/>
      </linearGradient>
      <linearGradient id={uid+'water'} x2="0" y2="1">
        <stop stopColor="var(--wl-far)"/><stop offset="1" stopColor="var(--wl-deep)"/>
      </linearGradient>
      <radialGradient id={uid+'glow'}>
        <stop stopColor="#fff3b4"/><stop offset="1" stopColor="#ffd468" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <path d="M0 0H560V76H0Z" fill={'url(#'+uid+'mist)'}/>
    <circle cx="320" cy="31" r="22" fill="#fff5cc"/>
    <path d="M0 31 78 12 138 32 175 13 196 27 215 25 256 46 301 37 369 51 413 19 427 24 441 18 492 7 560 28V84H0Z"
      fill="var(--wl-hill)" opacity=".45"/>
    <path d="M0 57 21 12 42 6 51 16 57 12 93 30 116 36 138 56 193 47 246 64H346L408 43 422 48 456 36 517 40 560 19V82H0Z"
      fill="var(--wl-hill)"/>
    <path className="wl-cloud" d="M-24 49Q62 34 131 42T309 44Q256 46 202 53T-24 55M324 31Q409 27 526 29L455 34Z"
      fill="var(--wl-silk)" opacity=".6"/>
    <path d="M0 63Q171 60 339 63T560 58V146H0Z" fill={'url(#'+uid+'water)'}/>
    <path d="M325 64h-13l9 3h-21l19 3h16l-12 2h-26l26 2h10l-13 5h-19l24 2h13l-18 3h-23l20 2h11l-19 6h-11l27 1"
      fill="#fff0b2" opacity=".6"/>
    <path d="M15 79h22m72 17h69m36-24h36m-28 55h59m126-43h32m13 47h65M114 139h48m-11-72h28m250 45h37"
      stroke="#f7efd2" opacity=".42" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M0 20 22 31 44 32 52 45 73 49 99 53 121 65 74 68 48 75 0 81ZM445 63l20-15 17 3 29-15 49-9v44l-56-4Z" fill="#244944"/>
    <g transform="translate(55 51)" fill="#253e38">
      <path d="M-14 1v-19h28V1" fill="#9f553a"/>
      <path d="M-10-3v-11h5v11m3 0v-11h5v11m3 0v-11h5v11" fill="#ffd796"/>
      <path d="M-26-21Q-15-17 0-32Q15-17 26-21L17-15H-17ZM-16-34Q-7-30 0-45Q7-30 16-34L8-29H-8Z"/>
      <path d="M-26-21Q-15-17 0-32Q15-17 26-21M0-42v-7" fill="none" stroke="#f0c685" strokeWidth="2"/>
    </g>
    <g fill="#fff7df" transform="translate(513 47)">
      <path d="M-10 4Q-31-1-21-25Q-16-11-3-12Q17-10 11 8L-6 9ZM7 6Q28 9 31-13Q41 1 29 9Q16 15 7 6"/>
      <path d="M-10 3Q-31-5-42-1Q-36 16-10 3" fill="#d6dcdb"/>
      <path d="M-14-11L-19-27L-7-21Q-3-23 3-21L16-29L13-10Q4-8 0-2Q-10-4-14-11"/>
      <path d="M-14-19L-10-17L-13-14ZM10-19L6-17L10-14Z" fill="#cd6d55"/>
      <path d="M-11-12l5 2m14-2-5 2m-5 4h2" stroke="#61392c" strokeWidth="2"/>
    </g>
    {center !== undefined && <line className="wl-ray" x1="0" x2="560" y1={y(center)} y2={y(center)}
      stroke="#ffedaf" strokeWidth="2.5" strokeDasharray="10 4"/>}
    {values.map((score,i)=><g key={i} transform={'translate('+(70+i*140)+' '+y(score ?? 0)+')'}>
      <ellipse rx="30" ry="5" fill="none" stroke="#f0f5e2" opacity=".62"/>
      <g className="wl-lotus" style={{animationDelay:-i*.75+'s'}}>
        {score === 1 && <circle cy="-8" r="28" fill={'url(#'+uid+'glow)'}/>}
        <g fill={score===null?'#284e53':score?'#ffd581':'#dc8973'} stroke={score===null?'#dee8d8':'#914c3c'} strokeWidth="1">
          <path d="M0 2Q-17 1-21-12Q-3-13 0 2M0 2Q17 1 21-12Q3-13 0 2"/>
          <path d="M0 2Q-11-7 0-24Q11-7 0 2"/>
        </g>
      </g>
      <path d="M-18 6h36m-26 4H9m-12 4h7" stroke="#ffeabe" strokeWidth="1.7" strokeLinecap="round" opacity=".65"/>
    </g>)}
  </svg>;
}

function Audit({onAttempt, resetFeedback, aided}) {
  const [marked, mark] = useState([]);
  const scores = forged.map((n, i) => marked.includes(i) ? null : n);
  function toggle(i) {
    resetFeedback();
    mark(marked.includes(i) ? marked.filter(j=>j!==i) : [...marked, i]);
  }
  return <>
    <p className="wd-question">灵狐把没收到的成绩也写成了 0 分。点选还不知道得分的卷，先让分数留空。</p>
    <div className="wd-diagram wl-board">
      <LakeView values={scores}/>
      <div className="wl-papers">{scripts.map((name, i)=>
        <button key={name} type="button" className="wl-paper" aria-pressed={marked.includes(i)}
          data-trace={aided && receipts[i] === null} onClick={()=>toggle(i)}>
          <b>{name}卷</b>
          <strong>{scores[i]===null?'留空':scores[i]+' 分'}</strong>
          <small>{receipts[i]===null?'已超时':'有回执'}</small>
        </button>)}</div>
      <div className="wl-audit" role="status">{marked.length
        ? '已留空 '+marked.length+' 份 · 等待补判后再算均值'
        : '按灵狐的记录，平均分 0.75 · 甲比均分高 0.25'}</div>
    </div>
    <p className="wd-note">评分结果叫回执。有回执的 0 分要保留，超时说明还没收到成绩。再点一次能恢复。</p>
    {aided && <p className="wl-help">丁卷的判分回执缺失。验令印已在卷上标红。</p>}
    <button type="button" className="wd-btn wd-primary" disabled={!marked.length}
      onClick={()=>onAttempt(...inspect(marked))}>核对留空的卷</button>
  </>;
}

function Restore({onAttempt, resetFeedback, aided}) {
  const [paper, choose] = useState('');
  const [checker, set] = useState('');
  const [passed, finish] = useState(false);
  function select(update, value) { resetFeedback(); update(value); }
  function go() {
    const result = recheck(paper, checker);
    finish(result[0]);
    onAttempt(...result);
  }
  return <>
    <p className="wd-question">丁卷只缺成绩。先选要重判的答卷，再选评分程序（判题器）的版本。</p>
    <div className="wd-diagram wl-board">
      <LakeView values={passed?[1,1,1,1]:receipts}/>
      <div className="wl-summary" role="status">
        <span>原稿 <b>{original}</b></span><span>原判题器 <b>{version}</b></span>
        <span>回执 <b>{passed?'4 / 4':'3 / 4'}</b></span>
      </div>
    </div>
    <p className="wd-note">「丁 04」是原答卷的编号，v2 表示第 2 版。相同程序给同一份卷打分，结果固定。换答案或规则，分数就可能变。</p>
    <div className="wl-pair wl-copy" role="group" aria-label="选择答卷">
      <b>答卷</b>{['丁 05', original].map((id,i)=>
        <button type="button" key={id} className="wd-btn" aria-pressed={paper===id}
          data-trace={aided && id===original} onClick={()=>select(choose,id)}>{id} · {i?'原稿':'改写'}</button>)}
    </div>
    <div className="wl-pair wl-rule" role="group" aria-label="选择判题器">
      <b>判题器</b>{[version, 'v3'].map(id=>
        <button type="button" key={id} className="wd-btn" aria-pressed={checker===id}
          data-trace={aided && id===version} onClick={()=>select(set,id)}>{id}</button>)}
    </div>
    {aided && <p className="wl-help">验令印已圈出与原记录一致的两项。</p>}
    <button type="button" className="wd-btn wd-primary" disabled={!paper || !checker} onClick={go}>补判丁卷</button>
  </>;
}

function Align({onAttempt, resetFeedback, aided}) {
  const [center, set] = useState(.5);
  const deltas = deviations(center);
  function adjust(n) {resetFeedback(); set(n);}
  return <>
    <p className="wd-question">又来 4 份卷。拖动滑块找出平均分，让高出的分数和低的分数正好抵消。</p>
    <div className="wd-diagram wl-board">
      <LakeView values={finalScores} center={center}/>
      <div className="wl-deltas">{scripts.map((s,i)=><div key={s}>
        {s} · {finalScores[i]} 分
        <b data-sign={Math.sign(deltas[i])}>{signed(deltas[i])}</b>
      </div>)}</div>
    </div>
    <p className="wd-note">虚线是你猜的平均分。下方数字是每份得分减去你猜的数，正数表示高出，负数表示低于。这次乙卷的 0 分是真的。</p>
    <div className="wl-center">
      <b>猜 {center}</b>
      <button type="button" className="wd-btn" aria-label="调低平均分" disabled={center===0} onClick={()=>adjust(center-.25)}>−</button>
      <input type="range" aria-label="调整猜测的平均分" value={center} min="0" max="1" step="0.25"
        onChange={e=>adjust(Number(e.target.value))}/>
      <button type="button" className="wd-btn" aria-label="调高平均分" disabled={center===1} onClick={()=>adjust(center+.25)}>+</button>
    </div>
    {aided && <output className="wl-help">验令印 · 四份差值合计 {signed(deltas.reduce((a,b)=>a+b,0))}</output>}
    <button type="button" className="wd-btn wd-primary" onClick={()=>onAttempt(...balance(center))}>核对平均分</button>
  </>;
}

const rounds = [Audit, Restore, Align];
export default function Lake({round, onAttempt, resetFeedback, relics = []}) {
  const [aided, set] = useState(false);
  const Trial = rounds[round];
  return <div className="wd-lake">
    <Trial {...{onAttempt,resetFeedback,aided}}/>
    {relics.includes('gate') && <button type="button" className="wl-seal" aria-pressed={aided}
      onClick={()=>set(!aided)}>验令印 · {['查判分','对原卷','算合计'][round]} {aided?'−':'+'}</button>}
  </div>;
}
