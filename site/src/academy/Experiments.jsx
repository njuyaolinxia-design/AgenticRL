import React, {useState} from 'react';
import LabMark from './LabMark';
import './Experiments.css';

// Reset only the simulation. Finished labs are also kept in the learner's journal.
function Bench({hint, onReset, children}) {
  return <div className="exp-lab">
    <div className="exp-head">
      <span>{hint}</span>
      <button type="button" className="exp-reset" onClick={onReset} aria-label="重置实验">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 10a8.5 8.5 0 1 1 1.8 8M4 4v6h6"/>
        </svg>
        重置
      </button>
    </div>
    {children}
  </div>;
}

function Note({children}) {
  return <div className="exp-note" role="status" aria-atomic="true">{children}</div>;
}

function Options({label, items, value, onChange}) {
  return <div className="exp-options" role="group" aria-label={label}>
    {items.map((text, i) => <button type="button" className="exp-choice" aria-pressed={value === i}
      key={text} onClick={() => onChange(i)}>{text}</button>)}
  </div>;
}

// The same little ferry appears in the lookout and the two-pass journey.
function Boat() {
  return <g strokeLinecap="round" strokeLinejoin="round">
    <path d="M-44 4q22-3 51-1l39 1-60 3-26-2" fill="#24594f" opacity=".24"/>
    <path d="M-24-6v-14q12-15 32-2l5 17Z" fill="currentColor"/>
    <path d="M-24-6v-14l8-3 2 16M-10-24l2 18M0-22l4 16" fill="none" stroke="#eeddb2" strokeWidth="1.6"/>
    <path d="M-14-8v-8q-1-11-11-5l-1 12Z" fill="#2f3730"/>
    <path d="M-44-13q44 10 88-1L30 0l-57 1Z" fill="#283d39"/>
    <path d="M-40-10q35 10 79-1" fill="none" stroke="#d8bd8c" strokeWidth="1.8"/>
    <path d="M20-7l3-12 7-1-2 12m-9-15 8-6 7 7Z" fill="#203e37"/>
    <path d="m17-19 23 22" stroke="#54382a" strokeWidth="1.7"/>
    <path d="M-32 5h13m8 2h22m13-3h13m-59 7h12" stroke="#fff" opacity=".75"/>
  </g>;
}

function Arch() {
  return <g transform="translate(320 81)">
    <path d="M-132 1q38 6 68-19Q0-67 64-18q32 24 68 19v13H48C40-37-40-37-48 14h-84Z" fill="#637c70"/>
    <path d="M-47 13C-40-36 40-36 47 13M-132 0q38 6 68-19Q0-68 64-19q32 24 68 19" fill="none" stroke="#374c42" strokeWidth="4"/>
    <path d="M-51 12C-44-42 44-42 51 12M-39-25l6 7m12-17 4 8M0-39v9m21-5-4 8m16 9 6-7" fill="none" stroke="#b5b8a1" strokeWidth="2"/>
    <path d="M-103 7V-9m26 8v-16m24 1v-15m23 6v-18m30 15v-20m30 23v-18m23 27v-15m24 30v-16m26 24V-9M-123-5q28 5 61-20Q0-74 62-25 90-3 123-5" fill="none" stroke="#3d544d" strokeWidth="2.6"/>
    <path d="M-50 18h30m20 6h42M-72 21h8M34 19h29" stroke="#38645b" opacity=".4"/>
  </g>;
}

function River({bridge = false, position}) {
  return <svg className="exp-river" viewBox="0 0 640 192" aria-hidden="true">
    <rect width="640" height="192" fill="#f4efdc"/>
    <circle cx="483" cy="35" r="21" fill="#d7845f" opacity=".8"/>
    <path d="M0 12l27 8 15 30 45-33 16-14 12 9 31 47 28-27 13-5 28 31 13-15 22 14 41-47 18-7 61 46 32-30 32 23 13 12 44-13 17 9 47-35 35 3 25-13 25 9v87H0Z" fill="#93b4a8" opacity=".29"/>
    <path d="M0 80 76 42l7 5 14-14 26 29 12-12 31 19 33-32 15-3 42 27 41 8 55-17 23-10 18 6 32 23 19-4 45-17 21 5 28-30 33 21 25-30 17-8 27 18v65H0Z" fill="#688d84" opacity=".35"/>
    <path d="M0 26q41 3 71 33t103 24H0M640 42q-29-20-61 10t-83 29h144" fill="#3d6c63" opacity=".62"/>
    <path d="M0 83Q92 81 316 84L640 81V192H0Z" fill="#c3dcd0"/>
    <path d="M0 85h640v14q-55-8-121-4t-134-1-139-5-120 6-126-1Z" fill="#fff9e7" opacity=".6"/>
    <path d="M37 140h89m12-40h50m92 58h37m-223 10h29m95-49h41m76-19h47m10 35h70m71-33h57m-26 38h48m-230 32h84" stroke="#fff" strokeWidth="2" opacity=".8"/>
    <path d="M3 112h63m12 25h31m35-25h28m-2 42h48m127-20h37m108 25h43m7-26h68m-308 47h73" stroke="#3c7468" strokeWidth="1.6" opacity=".27"/>
    <path d="M144 22q9-2 12 4 4-9 15-10m-2 14q6-1 9 4 3-6 10-8" fill="none" stroke="#34564d" strokeWidth="2"/>
    <path d="M-4 106 13 92l22 28-3 13 19 23 13 1 23 35H0M641 116l-20-16-23 25 2 12-20 22 1 10-18 23h78" fill="#366257"/>
    <path d="M-4 120q24-11 26-6l-10 20 23 3 8 20 11 5 8 28H0m640-68q-37 15-28 24l12 7-28 15-8 24h54" fill="#20453d"/>
    <path d="M595 155q13-20 8-43t24-41m-22 46q-1-16-26-23m24 17 21-13" stroke="#314e45" strokeWidth="6" fill="none"/>
    <path d="M580 84q16-4 17 10l-50 3q3-11 18-10 1-12 15-3M607 72q-12-16 8-16 12-20 25-6v35l-48-6q1-10 15-7M596 98q5-8 16-7l5-6q16-1 18 10Z" fill="#22493f"/>
    {bridge ? <Arch/> : <g>
      <path d="M289 118l17-25 11 1 17-24 23 12 22 40Z" fill="#3d6159"/>
      <path d="M289 118l18-24 10 1 17-25-11 35-16 14m39-19 11-18 21 39Z" fill="#708d7e"/>
      <path d="M281 119q72 7 111 2m-83 6h10m13 1h33" stroke="#fffbe8" strokeWidth="2.6" fill="none"/>
    </g>}
    <path d={bridge ? 'M96 124H540' : position === 'straight' ? 'M96 112H260' : 'M96 112C230 112 210 160 339 160S460 114 526 109'}
      fill="none" stroke="#3a695c" strokeWidth="2.6" strokeDasharray="5 8" opacity=".64"/>
    <g className="exp-vessel" data-place={position} color="#ae4131"><Boat/></g>
  </svg>;
}

// 1. Steer once, then turn over the three log entries to attach their names.
function Lookout() {
  const [move, setMove] = useState(null);
  const [open, setOpen] = useState([]);
  const avoided = move === 1;
  const texts = ['前方有礁石', avoided ? '向右绕行' : '直行', avoided ? '得 0 分' : '得 −1 分'];
  return <Bench hint="选一次航向，再翻开三张记录，给这一步里的三件事起名字。"
    onReset={() => {setMove(null); setOpen([]);}}>
    <River position={move == null ? 'start' : avoided ? 'bypass' : 'straight'}/>
    <Options label="选择航向" items={['直行', '向右绕行']} value={move} onChange={setMove}/>
    {move != null && <div className="exp-slips">
      {['观察', '动作', '奖励'].map((label, i) => {
        const shown = open.includes(i);
        return <button type="button" className="exp-slip" key={label} aria-pressed={shown}
          onClick={() => setOpen(shown ? open.filter(x => x !== i) : [...open, i])}>
          <span>{texts[i]}</span>
          {shown ? <b>{label}</b> : <span className="exp-cover">翻开</span>}
        </button>;
      })}
    </div>}
    <Note>{move == null ? '前方有礁石。这一步撞上礁石会扣 1 分，安全绕开得 0 分。'
      : <>{avoided ? '绕开了礁石。0 分也是一条反馈。' : '撞上了礁石。这一步得 −1 分。'}
        {open.length === 3 ? '换条路线试试。看到的礁石一样，动作变了，奖励也变了。' : '翻开记录，看看哪件事发生在选择之前。'}</>}</Note>
    <LabMark id="j1" checks={[open.length === 3]}/>
  </Bench>;
}

// 2. Entries retain their original arrival numbers even when re-grouped.
const logbook = [
  ['青', '一', '启程'], ['朱', '一', '启程'], ['青', '一', '到岸'],
  ['青', '二', '启程'], ['朱', '一', '到岸'], ['青', '二', '到岸'],
];

function Logbook() {
  const [mode, setMode] = useState(0);
  const [cut, setCut] = useState(false);
  const groups = new Map();
  logbook.slice(0, cut ? 4 : 6).forEach(([boat, round, action], i) => {
    const key = ['收件顺序', boat + '舟', boat + '舟 · 第' + round + '趟'][mode];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({i, boat, round, action});
  });
  return <Bench hint="两艘船共跑了三趟，航簿只摘录启程和到岸。换种整理方式，把同一趟的记录排到一起。"
    onReset={() => {setMode(0); setCut(false);}}>
    <Options label="整理记录" items={['按时间', '按船', '按船和趟']} value={mode} onChange={setMode}/>
    <div className="exp-logs">
      {Array.from(groups, ([key, entries]) => <div key={key} className="exp-row">
        <b>{key}</b>
        <div className="exp-events">
          {entries.map(({i, boat, round, action}) => <span key={i} className={boat === '青' ? 'exp-blue' : 'exp-rust'}>
            <small>{i + 1}</small> {mode === 0 && boat + '舟 '}{mode !== 2 && '第' + round + '趟 '}{action}
          </span>)}
        </div>
      </div>)}
    </div>
    <label className="exp-tick">
      <input type="checkbox" checked={cut} onChange={e => setCut(e.target.checked)}/>
      只收前 4 条记录
    </label>
    <Note>{mode === 0 ? '数字代表收到的先后。第 2 条和第 3 条挨着，却来自两艘船。'
      : mode === 1 ? '青舟第 3 条到岸后，第 4 条已经从起点重新出发。只按船分，两趟会接到一起。'
      : cut ? '只有青舟第一趟完整。另外两趟还没收到到岸记录。收到一批数据，并不保证每趟都结束了。'
      : '分出了三趟，每趟都有头有尾。试着只收前 4 条，观察哪一趟还能从头读到尾。'}</Note>
    <LabMark id="j2" checks={[mode === 2 && cut]}/>
  </Bench>;
}

function Meter({label, value, display = value}) {
  return <div className="exp-meter">
    <span>{label}</span>
    <span className="exp-track" aria-hidden="true"><i style={{width: value * 100 + '%'}}/></span>
    <b>{display}</b>
  </div>;
}

// 3. Only enabled updates move the estimate halfway toward the terminal reward.
function Learn() {
  const [enabled, setEnabled] = useState(false);
  const [runs, setRuns] = useState([]);
  const updates = runs.filter(Boolean).length;
  const value = 1 - 0.5 ** updates;
  const last = runs[runs.length - 1];
  return <Bench hint="每趟得 1 分。开启更新前后，选路表有什么变化？"
    onReset={() => {setEnabled(false); setRuns([]);}}>
    <div className="exp-tools">
      <label className="exp-tick"><input type="checkbox" checked={enabled}
        onChange={e => setEnabled(e.target.checked)}/>到岸后更新估值</label>
      <button type="button" className="exp-action" disabled={runs.length === 6}
        onClick={() => setRuns([...runs, enabled])}>{runs.length === 6 ? '六趟已完成' : '划到对岸 ＋1'}</button>
    </div>
    <div className="exp-board">
      <div className="exp-scoreline">
        <span>累计得分 <b>{runs.length}</b></span>
        <span>更新次数 <b>{updates}</b></span>
      </div>
      <div className="exp-meter exp-scale" aria-hidden="true">
        <small>动作</small>
        <span><small>0</small><small>0.5</small><small>1</small></span>
        <small>估值</small>
      </div>
      <Meter label="划到对岸" value={value}/>
      <Meter label="原地停船" value={0}/>
    </div>
    <Note>{last === undefined ? '两种选择的估值都是 0。勾选只会改变下一趟的处理方式。'
      : last ? <>上一趟，划到对岸的估值从 <b>{1 - 0.5 ** (updates - 1)}</b> 向 1 走了一半，变成 <b>{value}</b>。原地停船没有被试过，仍是 0。</>
      : <>上一趟得了 1 分，只记在总分里，划到对岸的估值仍为 <b>{value}</b>。</>}
      {runs.length === 6 && ' 重置后可以换一种次序试试。'}</Note>
    <LabMark id="j3" checks={[runs.includes(false), updates > 0]}/>
  </Bench>;
}

// 4. Recompute only the second pass when the learner changes the discount.
function Bridge() {
  const [step, setStep] = useState(0);
  const [discount, setDiscount] = useState(9);
  const target = discount / 20;
  const estimate = discount / 40;
  return <Bench hint="沿同一条路走两趟。每走一步，就把刚才那个动作的估值向目标移动一半。"
    onReset={() => {setStep(0); setDiscount(9);}}>
    <River bridge position={['dock', 'bridge', 'bank', 'second-bridge'][step]}/>
    <div className="exp-banks">
      <span>渡口到桥 <b>{step === 3 ? estimate : 0}</b></span>
      <span>石桥到岸 <b>{step >= 2 ? 0.5 : 0}</b></span>
      <span>到岸得 <b>1 分</b></span>
    </div>
    <div className="exp-tools">
      <label className="exp-slider">
        <span>未来收益计入 <b>{discount * 10}%</b></span>
        <input type="range" min="0" max="10" value={discount} aria-valuetext={discount * 10 + '%'}
          onChange={e => setDiscount(Number(e.target.value))}/>
      </label>
      <button type="button" className="exp-action" onClick={() => setStep((step + 1) % 4)}>
        {['第一趟 · 到桥', '第一趟 · 到岸', '第二趟 · 再到桥', '重新走两趟'][step]}
      </button>
    </div>
    <Note>{[
      '从渡口出发。走到桥边得 0 分，继续走到对岸得 1 分。现在两步的估值都是 0。',
      '到桥得 0 分。还不知道从桥到岸能得多少分，未来这部分也按 0 算。第一步的估值保持 0。',
      '到岸得 1 分，这一趟结束。第二步的估值从 0 向 1 走一半，变成 0.5。第一步还没有再次更新。',
      <>再次到桥仍得 0 分。这次目标是 0 ＋ {discount / 10} × 0.5 ＝ {target}。从 0 走一半，第一步的估值变成 <b>{estimate}</b>。拖动滑块重算这一步。</>,
    ][step]}</Note>
    <LabMark id="j4" checks={[step === 3 && discount !== 9]}/>
  </Bench>;
}

// 5. null means no score. Ignoring a loss after computing the mean cannot undo a bad mean.
const grading = [
  {label: '正常', score: 1, stamp: '原分', note: '四份卷都判完了。模拟一次 B 卷超时，留意 A 卷的差值。'},
  {label: '超时计零', score: 0, stamp: '填零', note: 'B 的分数丢了。填入 0 会拉低平均分，A 的原分没变，差值却变大了。'},
  {label: '事后跳过', score: 0, stamp: '填零', note: '先给 B 填 0 算平均分，之后才跳过 B。这个 0 已经进了平均分，仍会影响 A。'},
  {label: '提前排除', score: null, stamp: '缺分', note: '只算 A、C、D，A 的差值变成 2/3。排除 B 也改变了比较对象。'},
  {label: '原卷重评', score: 1, stamp: '重评', note: '这次重评拿回了原分，A 的差值回到 0.5。换一份新答案就不能做这种对照了。'},
];
function Grading() {
  const [mode, setMode] = useState(0);
  const {score, stamp, note} = grading[mode];
  const papers = [1, score, 0, 0];
  const valid = papers.filter(s => s !== null);
  const sum = valid.reduce((a, b) => a + b, 0);
  const mean = sum / valid.length;
  const gap = 1 - mean;
  return <Bench hint="换一种判卷规则，A 高出平均分多少？"
    onReset={() => setMode(0)}>
    <div className="exp-papers">
      {papers.map((n, i) => <div key={i} className={'exp-paper' + (i === 1 ? ' exp-rust' : '')}>
        <span>{'ABCD'[i]} 卷</span>
        <b>{n ?? '？'}</b>
        <small>{i === 1 ? stamp : '原分'}</small>
      </div>)}
    </div>
    <Options label="B 卷的处理规则" items={grading.map(rule => rule.label)} value={mode} onChange={setMode}/>
    <div className="exp-board">
      <Meter label={'平均分 ' + sum + ' ÷ ' + valid.length} value={mean} display={score === null ? '1/3' : mean}/>
      <Meter label="A 减平均分" value={gap} display={score === null ? '2/3' : gap}/>
    </div>
    <Note><b>{grading[mode].label}</b>　{note}</Note>
    <LabMark id="j5" checks={[mode === 1, mode === 4]}/>
  </Bench>;
}

function Ratio({label, n, total}) {
  const percent = Math.round(n / total * 1000) / 10;
  return <div className="exp-ratio">
    <span>{label}</span><span>{n} ÷ {total}</span><b>{percent}%</b>
  </div>;
}

// 6. Recovering a record changes the evidence, never the number of attempts.
function Evaluation() {
  const [successes, setSuccesses] = useState(60);
  const [failures, setFailures] = useState(20);
  const known = successes + failures;
  const missing = 100 - known;
  return <Bench hint="这 100 趟航行里，有 20 条结果没送到。每次找回 5 条，比较三种百分比。"
    onReset={() => {setSuccesses(60); setFailures(20);}}>
    <div className="exp-counts">
      <div className="exp-hundred" aria-hidden="true">
        {Array.from({length: 100}, (_, i) => (
          <i key={i} className={i < successes ? 'exp-good' : i < known ? 'exp-bad' : 'exp-lost'}/>
        ))}
      </div>
      <div className="exp-key">
        <span><i className="exp-good"/>成功 {successes}</span>
        <span><i className="exp-bad"/>失败 {failures}</span>
        <span><i className="exp-lost"/>未判定 {missing}</span>
      </div>
    </div>
    <div className="exp-options">
      <button type="button" className="exp-choice" disabled={!missing} onClick={() => setSuccesses(successes + 5)}>补回 5 条成功</button>
      <button type="button" className="exp-choice" disabled={!missing} onClick={() => setFailures(failures + 5)}>补回 5 条失败</button>
    </div>
    <div className="exp-board">
      <Ratio label="全部中确认成功" n={successes} total={100}/>
      <Ratio label="已判定中成功" n={successes} total={known}/>
      <Ratio label="判定覆盖率" n={known} total={100}/>
    </div>
    <Note>{missing
      ? <>还有 {missing} 趟不确定。即使同一批船没有再出发，补齐后成功率也可能在 <b>{successes}% 到 {successes + missing}%</b> 之间。</>
      : <>100 趟都有了结果，两种成功率都为 <b>{successes}%</b>。重置后换种组合，看看最初的 75% 能变成多少。</>}
    </Note>
    <LabMark id="j6" checks={[missing === 0]}/>
  </Bench>;
}

const experiments = [Lookout, Logbook, Learn, Bridge, Grading, Evaluation];

export default function Experiment({id}) {
  const Lab = experiments[id - 1];
  return Lab ? <Lab/> : null;
}
