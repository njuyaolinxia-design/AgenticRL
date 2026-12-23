import React, {useEffect, useId, useRef, useState} from 'react';
import {batchAt, guesses, millFrames, millResult, patch} from './mill.js';
import './mill.css';

const questions = [
  '开始时没有答卷。每秒先送来 12 份，再批完 8 份。10 秒后还有几份没批？',
  '还剩 40 份没批，每秒能批 8 份。要在 20 秒内全部批完，每秒最多还能接几份新卷？',
  '现在用代码答卷训练 AI。每秒先收到 12 份，再按顺序取走 8 份训练。第几秒取走第 24 份？',
];

function WaterMill({gate, pending, running, highlight}) {
  const sky = useId().replace(/[^a-z0-9-]/gi, '');
  const bundles = Math.ceil(pending / 4);
  return (
    <svg className="wd-mill-scene" viewBox="-140 0 640 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor="var(--mill-sky)" />
          <stop offset=".72" stopColor="var(--mill-mist)" />
        </linearGradient>
      </defs>
      <path fill={`url(#${sky})`} d="M-140 0h640v96h-640z" />
      <circle fill="#d87044" opacity=".65" cx="104" cy="22" r="10" />
      <g fill="var(--mill-hill)">
        <path opacity=".22" d="M-140 72v-42l42 12 56-30 23 9 18-5 55 33 38-12 42 10 55-35 21 15 14-4 47 25 69-32 44 21 87-22 29 26v31z" />
        <path opacity=".34" d="M-140 71V24l89 24 38-17 80 26 89-20 64 22 70-27 58 17 43-29 34 14 50-18 25 13v42z" />
        <path fill="var(--mill-mist)" opacity=".55" d="M5 41l89-4 32 3 69 1-95 4zm167-9 69-4 49 3-71 2z" />
        <path d="M-140 80V33l135 12 28 10 46 13 162-5 109-10 29-12 40 4 63-18 28 8v45z" />
      </g>
      <path fill="var(--mill-water)" d="M-140 72h640v24h-640z" />
      <g stroke="#faf6db" opacity=".55" strokeLinecap="round">
        <path className="wd-mill-ripples" d="M-120 82h41m16 5h83m18 2h21m36-8h26m61 8h50m2-5h59m20 7h73m29-12h89" />
        <path d="M-29 76h48m30 8h17m95 2h33m72 6h17m16-8h46m24-7h38" />
      </g>
      {/* Feed gate. Its opening follows the slider, even before a run. */}
      <g stroke="#654536" strokeWidth="2">
        <path fill="#9d6a43" d="M33 31h6v50h-6zm44 0h6v50h-6zM28 32h61v5H28z" />
        <path fill="#c29263" d={`M40 38H76V${71 - gate * 2.2}H40Z`} />
        <path stroke="#e4c59a" d="M42 41h32" />
      </g>
      <path fill="#effbef" opacity=".65" d={`M40 ${72 - gate * 2.2}H76L87 77H40Z`} />
      {gate > 0 && <path className="wd-mill-sluice" stroke="#fff7e1" strokeWidth="1.7" strokeDasharray="4 4"
        fill="none" d={`M45 ${73 - gate * 2.1}V73q3 6 13 5M57 ${73 - gate * 2.1}V74q5 4 15 3M70 ${73 - gate * 2.1}Q70 76 88 76`} />}
      {/* Raised wooden rack and rolls. Each bundle holds up to four papers. */}
      <path stroke="#49342b" strokeWidth="5" d="M106 73v12m115-12v12m-107-2 15-11m84 11-16-11" />
      <path stroke="#654536" strokeWidth="2" fill="#b48958" d="M95 67h136v6H95z" />
      {Array.from({length: bundles}, (_, i) => (
        <g key={i} transform={`translate(${211 - (i % 6) * 19} ${62 - 10 * Math.floor(i / 6)})`}>
          <rect x="-8" y="-4" width="17" height="8" rx="2" fill={highlight === i ? '#ffcd54' : '#ffe4a3'} stroke="#714123"/>
          <ellipse cx="-6" cy="0" rx="2" ry="3.8" fill="#d39e67" stroke="#714123" />
          <path stroke="#b03624" strokeWidth="2" d="M2-4v8" />
        </g>
      ))}
      {/* A tiled roof, lantern and wheel on the far bank. */}
      <path fill="#c6a375" stroke="#503d30" strokeWidth="2" d="M273 28h61v43h-61z" />
      <path fill="#293e3b" d="M276 36h55v6h-55zm22 9h23v25h-23zm-34-15q16-3 27-20h21q10 17 32 20l6-4-6 9h-85l-5-9z" />
      <path stroke="#ccae77" strokeWidth="1.5" fill="none" d="M285 10h33m-56 21h81m-37 14v25m8-25v25m-17-17h24m-24 8h24" />
      <path stroke="#513324" strokeWidth="1.6" d="M341 33v21" />
      <rect fill="#c74c30" x="337" y="38" width="8" height="11" rx="3" />
      <g transform="translate(267 49)">
        <g className={running ? 'wd-mill-wheel wd-mill-turning' : 'wd-mill-wheel'} stroke="#5f402e">
          <circle r="31" fill="none" strokeWidth="5" />
          <circle r="31" fill="none" stroke="#ca9564" strokeWidth="2.5" />
          {Array.from({length: 12}, (_, i) => (
            <g key={i} transform={`rotate(${30 * i})`}>
              <path strokeWidth="2.7" d="M0 0v-35" />
              <path fill="#b17c47" d="M-4-37h10v5H-4z" />
            </g>
          ))}
          <circle r="6" fill="#dda05a" strokeWidth="2" />
        </g>
      </g>
      <path d="M249 81l16-3 22 2 9 4-35 2-17-1z" fill="var(--mill-water)" />
      <path stroke="#fff7e1" fill="none" d="M238 82l16-2 17 2 23-3m-42 7h13m9-1h14" />
    </svg>
  );
}

function Ledger({round, frame, assisted}) {
  const {tick, used, pending} = frame;
  const batch = round === 2 ? batchAt(tick) : null;
  if (!batch) return (
    <div className="wd-mill-ledger">
      <span>经过时间 <b>{tick} 秒</b></span>
      <span>已批 <b>{used}</b></span>
      <span>待批 <b>{pending}</b></span>
    </div>
  );
  return (
    <div className="wd-mill-ledger">
      <span>新收到 <b data-found={assisted && batch.generatedFrom <= patch && batch.generatedTo >= patch}>{batch.generatedFrom}–{batch.generatedTo}</b></span>
      <span>训练取走 <b data-found={assisted && batch.trainedFrom <= patch && batch.trainedTo >= patch}>{batch.trainedFrom}–{batch.trainedTo}</b></span>
      <span>待用 <b>{pending}</b></span>
    </div>
  );
}

function MillRound({round, relics = [], onAttempt, resetFeedback}) {
  const [value, setValue] = useState(round === 2 ? 1 : 8);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [help, setHelp] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);
  const gate = round === 1 ? value : 12;
  const frames = millFrames(round, gate);
  const frame = frames[round === 2 ? value : elapsed];
  const assisted = help && relics.includes('ferry');
  const highlight = assisted && round === 2 && frame.used < patch && patch <= frame.used + frame.pending
    ? Math.floor((patch - frame.used - 1) / 4) : -1;

  function attempt(choice) {
    if (timer.current !== null) return;
    const result = millResult(round, choice);
    if (round === 2) return onAttempt(...result);
    const duration = frames.length - 1;
    function finish() {
      clearInterval(timer.current);
      timer.current = null;
      setElapsed(duration);
      setRunning(false);
      onAttempt(...result);
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return finish();
    setElapsed(0);
    setRunning(true);
    let tick = 0;
    timer.current = setInterval(() => {
      tick += 1;
      if (tick === duration) finish();
      else setElapsed(tick);
    }, 1100 / duration);
  }

  function change(next) {
    resetFeedback();
    setValue(next);
    setElapsed(0);
  }

  const minimum = round === 2 ? 1 : 0;
  const maximum = round === 2 ? 4 : 12;
  const readout = round === 2 ? `第 ${value} 秒` : `${value} 份/秒`;
  return (
    <div className="wd-mill">
      <p className="wd-question">{questions[round]}</p>
      <p className="wd-note">{[
        '点一个答案，看水车演示。下方「待批」是还在排队的份数。',
        '拖动滑块或按加减号，设置每秒送来的新卷数。每次开闸都从积压 40 份开始。',
        '按加减号切换时间。数字范围是答卷编号，如 1–8 表示第 1 到第 8 份。看「训练取走」一栏。',
      ][round]}</p>
      <div className="wd-diagram wd-mill-board">
        <WaterMill gate={gate} pending={frame.pending} running={running} highlight={highlight} />
        <Ledger round={round} frame={frame} assisted={assisted} />
      </div>
      {round === 0 ? (
        <div className="wd-actions wd-mill-options">
          {guesses.map(guess => <button key={guess} type="button" disabled={running}
            className="wd-btn" onClick={() => attempt(guess)}>{guess} 份</button>)}
        </div>
      ) : (
        <>
          <div className="wd-mill-adjust">
            <strong>{readout}</strong>
            <button type="button" className="wd-btn" onClick={() => change(value - 1)} disabled={running || value === minimum}
              aria-label={round === 1 ? '关小一格' : '前一秒'}>−</button>
            <input type="range" min={minimum} max={maximum} step="1" value={value}
              aria-label={round === 1 ? '每秒放行的新卷数' : '回放训练队列'} aria-valuetext={readout}
              disabled={running} onChange={e => change(Number(e.currentTarget.value))} />
            <button type="button" className="wd-btn" onClick={() => change(value + 1)} disabled={running || value === maximum}
              aria-label={round === 1 ? '开大一格' : '后一秒'}>+</button>
          </div>
          <button type="button" className="wd-btn wd-primary wd-mill-run" disabled={running}
            onClick={() => attempt(value)}>{round === 2 ? '选第 ' + value + ' 秒' : running ? '放卷中…' : '开闸 20 秒'}</button>
        </>
      )}
      {relics.includes('ferry') && <button type="button" className="wd-mill-guide" aria-expanded={help} onClick={() => setHelp(!help)}>
        观水印 · 看排队情况 {help ? '−' : '+'}
      </button>}
      {assisted && <p className="wd-note">
        {[
          '每秒进 12 份，出 8 份，差额 4 份。每个卷筒能装 4 份。',
          gate < 8 ? `当前每秒最多可消掉 ${8 - gate} 份积压。` : gate === 8 ? '进出相等，积压不变。' : `每秒还会多积 ${gate - 8} 份。`,
          '观水印已标出含第 24 份的编号段。金色卷筒表示它还在排队。',
        ][round]}
      </p>}
    </div>
  );
}

export default function Mill(props) {
  return <MillRound key={props.round} {...props} />;
}
