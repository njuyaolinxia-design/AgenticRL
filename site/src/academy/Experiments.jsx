import React, {useState} from 'react';
import {useCoaching} from './coach/useCoaching';
import {journeyGuide} from './coach/journey';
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

function Options({aim, label, items, value, onChange}) {
  return <div className="exp-options" role="group" aria-label={label}>
    {items.map((text, i) => <button type="button" className="exp-choice" aria-pressed={value === i}
      key={text} data-aim={aim+'-'+i} onClick={() => onChange(i)}>{text}</button>)}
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
function Lookout({children}) {
  const [move, setMove] = useState(null);
  const [open, setOpen] = useState([]);
  const avoided = move === 1;
  const texts = ['前方有礁石', avoided ? '向右绕行' : '直行', avoided ? '得 0 分' : '得 −1 分'];
  const {coach,mark}=useCoaching('j1',[open.length === 3],{move,open},journeyGuide);
  const hint = move == null ? '前面有礁石。你想怎么划？' : open.length === 3
    ? '三张记录卡都翻开了。'
    : '点卡片翻开记录。已翻开 ' + open.length + ' / 3 张。';
  const facts = ['划船前看到的情况叫「观察」。', '你替小船做的选择叫「动作」。', '划完这一桨得到的分数叫「奖励」。'];
  return <Bench hint={hint}
    onReset={() => {setMove(null); setOpen([]);}}>
    <River position={move == null ? 'start' : avoided ? 'bypass' : 'straight'}/>
    <Options aim="turn" label="选择航向" items={['直行', '向右绕行']} value={move} onChange={setMove}/>
    {move != null && <div className="exp-slips">
      {['观察', '动作', '奖励'].map((label, i) => {
        const shown = open.includes(i);
        return <button type="button" className="exp-slip" key={label} data-aim={'slip-'+i} aria-pressed={shown}
          onClick={() => setOpen(shown ? open.filter(x => x !== i) : [...open, i])}>
          <span>{texts[i]}</span>
          {shown ? <b>{label}</b> : <span className="exp-cover">翻开</span>}
        </button>;
      })}
    </div>}
    {move != null && <Note>
      {open.length === 3
        ? <>看见礁石是<b>观察</b>，选择{avoided ? '绕行' : '直行'}是<b>动作</b>，得 {avoided ? '0' : '−1'} 分是<b>奖励</b>。{avoided && '零分也算一次反馈。'}</>
        : <>{avoided ? '绕开礁石，得 0 分。' : '撞到礁石，得 −1 分。'}{open.length ? facts[open.at(-1)] : '点「翻开」，看看每张卡记了什么。'}</>}
    </Note>}
    {open.length === 3 && children}
    {coach}
    {mark}
  </Bench>;
}

// Each card is a message from a boat. Only the last round adds arrival order.
const trips = [
  {boat:1, trip:1, start:1, end:3},
  {boat:2, trip:1, start:2, end:5},
  {boat:1, trip:2, start:4, end:6},
];
const arrivals = trips.flatMap(row=>[row.start,row.end].map(n=>({...row,n}))).sort((a,b)=>a.n-b.n);

function Vessel({number}) {
  return <span className="log-vessel" data-boat={number}>
    <svg viewBox="-48 -36 96 50" width="48" height="25" aria-hidden="true"><Boat/></svg>
    <strong>{number}号船</strong>
  </span>;
}

function Logbook({children}) {
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState(null);
  const [repeated, setRepeated] = useState(false);
  const [received, receive] = useState(4);
  const head = React.useRef(null);
  const counting = step===2;
  const complete = trips.filter(t=>t.end<=received).length;
  const target = trips[step===0?1:2];
  const answer = counting ? trips.filter(t=>t.end<=4).length : step===0 ? target.boat : target.trip;
  const solved = pick===answer;
  const choose = n=>{
    if(solved)return;
    setRepeated(pick===n);
    setPick(n);
  };
  const next = n=>{
    setRepeated(false); setPick(null); setStep(n); receive(4);
    requestAnimationFrame(()=>head.current?.focus({preventScroll:true}));
  };
  const feedback = [
    ['船上的数字就是船号。每艘船只报自己的消息。',
     '1号船到岸，只能说明1号船到了。再找一找，出发的那艘船是几号？',
     '对上了！2号船出发，2号船到岸。要是同一艘船又跑了一趟呢？'],
    ['船号相同，再看是第几趟。每次重新出发都算新的一趟。',
     '第1趟已经结束了。我们要找的是这艘船再次出发后的到岸消息。',
     '配对成功。先看船号，再看第几趟。两个都相同，才是同一次过河。'],
    ['同一艘船、同一趟的出发和到岸都收到了，才算一对。',
     pick===0?'看看1号船的第1趟。能找到它出发和到岸的两条消息吗？':'只有一条到岸消息。找一找它跟哪条出发消息是一对。',
     '只有1号船的第1趟配齐了。其余两趟还在等到岸消息。'],
  ][step];
  const {coach,mark}=useCoaching('j2',[step===0&&solved,step===1&&solved,counting&&solved],{step,pick,received,complete,solved,repeated},journeyGuide);
  return <Bench hint="试着给出发和到岸消息配对。" onReset={()=>next(0)}>
    {coach}
    <div className="log-task" data-round={step+1}>
      <div className="log-title" ref={head} tabIndex={-1}>
        <strong>{['先认船号','再看第几趟','把消息配成对'][step]}</strong>
        <span>第 {step+1} / 3 步</span>
      </div>
      {!counting ? <>
        <div className="log-depart"><Vessel number={target.boat}/>
          <b>{step===1?'第2趟出发':'出发了'}</b>
        </div>
        <div className="log-ask">{step===0?'这艘船到岸了。点它发来的消息。':'1号船跑了两趟。哪条消息属于第2趟？'}</div>
        <div className="log-picks">
          {(step===0?[1,2]:[2,1]).map(n=>
            <button type="button" className="log-pair" key={step+'-'+n} aria-pressed={pick===n}
              data-hit={pick===n?solved:undefined} aria-disabled={solved}
              data-aim={(step===0?'boat-':'trip-')+n} onClick={()=>choose(n)}>
              <Vessel number={step===0?n:target.boat}/>
              <span>{step===1?'第'+n+'趟':''}到岸</span>
            </button>)}
        </div>
      </> : !solved ? <>
        <div className="log-ask">两艘船一共跑了三趟。先看收到的前四条消息。</div>
        <div className="log-list" role="list" aria-label="按收到消息的顺序排列">
          {arrivals.slice(0,4).map(({boat,trip,start,n})=>
            <div key={n} role="listitem"><small>第{n}条</small><Vessel number={boat}/>
              <span>第{trip}趟</span><strong>{n===start?'出发':'到岸'}</strong>
            </div>)}
        </div>
        <div className="log-ask">能配出几趟完整的出发和到岸记录？</div>
        <Options aim="count" label="已配对的趟数" items={['0 趟','1 趟','2 趟']} value={pick} onChange={choose}/>
      </> : <>
        <div className="log-count" role="status">已收到 {received} 条消息，配齐 <b>{complete} / 3</b> 趟</div>
        <div className="log-list log-paired">
          {trips.map(({boat,trip,start,end})=>
            <div key={start}><Vessel number={boat}/><span>第{trip}趟</span>
              <span>第{start}条出发</span><strong data-arrived={received>=end}>{received>=end?'第'+end+'条到岸':'等消息'}</strong>
            </div>)}
        </div>
      </>}
      <div className="log-help" role="status" data-retry={pick!==null&&!solved}>
        {counting && received>4 ?
          (received===5?'第5条是2号船第1趟到岸，配上了第2条。只差1号船的第2趟了。':
            '第6条和第4条也配上了。晚收到消息，不能算这趟失败。'):
          feedback[pick===null?0:solved?2:1]}
      </div>
      {solved&&(!counting?<button type="button" className="exp-action" data-aim="next" onClick={()=>next(step+1)}>
        {step===0?'下一步 · 同一艘船跑两趟':'下一步 · 两艘船一起报信'}
      </button>:received<6?<button type="button" className="exp-action" data-aim="receive" onClick={()=>receive(received+1)}>选做 · 接收第{received+1}条消息</button>:
        <button type="button" className="exp-choice" data-aim="rewind" onClick={()=>receive(4)}>回到只收到前四条时</button>)}
    </div>
    {children}
    {mark}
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
function Learn({children}) {
  const [enabled, setEnabled] = useState(false);
  const [runs, setRuns] = useState([]);
  const updates = runs.filter(Boolean).length;
  const value = 1 - 0.5 ** updates;
  const last = runs[runs.length - 1];
  const {coach,mark}=useCoaching('j3',[runs.includes(false), updates > 0],{enabled,runs,updates,value},journeyGuide);
  return <Bench hint="每次到岸得 1 分。先划一次，再勾选更新，看看估计能得几分。"
    onReset={() => {setEnabled(false); setRuns([]);}}>
    {coach}
    <div className="exp-tools">
      <label className="exp-tick"><input type="checkbox" data-aim="update" checked={enabled}
        onChange={e => setEnabled(e.target.checked)}/>到岸后更新估值</label>
      <button type="button" className="exp-action" data-aim="row" disabled={runs.length === 6}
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
    <Note>{last === undefined ? '总分记下已经拿到的分。估值是对下一次的预测，现在都从 0 开始。'
      : last ? <>上一趟，划到对岸的估值从 <b>{1 - 0.5 ** (updates - 1)}</b> 向 1 走了一半，变成 <b>{value}</b>。原地停船没有被试过，仍是 0。</>
      : <>这一趟只给总分加了 1，估值仍是 <b>{value}</b>。{!updates&&runs.length<6&&'勾选「到岸后更新估值」再划一次试试。'}</>}
      {runs.length === 6 && ' 重置后可以换一种次序试试。'}</Note>
    {children}
    {mark}
  </Bench>;
}

// 4. Recompute only the second pass when the learner changes the discount.
function Bridge({children}) {
  const [step, setStep] = useState(0);
  const [discount, setDiscount] = useState(9);
  const target = discount / 20;
  const estimate = discount / 40;
  const {coach,mark}=useCoaching('j4',[step === 3 && discount !== 9],{step,discount,target,estimate},journeyGuide);
  return <Bench hint="点按钮划三桨。第二次到桥时，再拖动滑块试试。"
    onReset={() => {setStep(0); setDiscount(9);}}>
    {coach}
    <River bridge position={['dock', 'bridge', 'bank', 'second-bridge'][step]}/>
    <div className="exp-banks">
      <span>渡口到桥 <b>{step === 3 ? estimate : 0}</b></span>
      <span>石桥到岸 <b>{step >= 2 ? 0.5 : 0}</b></span>
      <span>到岸得 <b>1 分</b></span>
    </div>
    <div className="exp-tools">
      <label className="exp-slider">
        <span>未来收益计入 <b>{discount * 10}%</b></span>
        <input type="range" data-aim="discount" min="0" max="10" value={discount} aria-valuetext={discount * 10 + '%'}
          onChange={e => setDiscount(Number(e.target.value))}/>
      </label>
      <button type="button" className="exp-action" data-aim="bridge" onClick={() => setStep((step + 1) % 4)}>
        {['第一趟 · 到桥', '第一趟 · 到岸', '第二趟 · 再到桥', '回到渡口'][step]}
      </button>
    </div>
    <Note>{[
      '从渡口出发。走到桥边得 0 分，继续走到对岸得 1 分。现在两步的估值都是 0。',
      '到桥得 0 分。还不知道从桥到岸能得多少分，未来这部分也按 0 算。第一步的估值保持 0。',
      '到岸得 1 分，这一趟结束。第二步的估值从 0 向 1 走一半，变成 0.5。第一步还没有再次更新。',
      <>第二次到桥。<br/>先算目标，眼前得分 ＋ 打折后的桥上估值。<br/>0 ＋ {discount / 10} × 0.5 ＝ <b>{target}</b>。<br/>再改估值，从 0 往目标走一半。<br/>{target} ÷ 2 ＝ <b>{estimate}</b>。{discount===9&&'试试把滑块拖到 100%。'}</>,
    ][step]}</Note>
    {children}
    {mark}
  </Bench>;
}

// 5. null means no score. Ignoring a loss after computing the mean cannot undo a bad mean.
const grading = [
  {label: '正常', score: 1, stamp: '原分', note: '四份卷都判完了。点「超时计零」，看看 A 和平均分的差。'},
  {label: '超时计零', score: 0, stamp: '填零', note: 'B 的分数丢了。填入 0 会拉低平均分，A 的原分没变，差值却变大了。'},
  {label: '算完才跳过 B', score: 0, stamp: '填零', note: '先给 B 填 0 算平均分，之后才跳过 B。这个 0 已经进了平均分，仍会影响 A。'},
  {label: '先去掉 B 再算', score: null, stamp: '缺分', note: '只算 A、C、D，A 的差值变成 2/3。排除 B 也改变了比较对象。'},
  {label: '重判 B 原卷', score: 1, stamp: '重评', note: '这次重评拿回了原分，A 的差值回到 0.5。换一份新答案就不能做这种对照了。'},
];
function Grading({children}) {
  const [mode, setMode] = useState(0);
  const {score, stamp, note} = grading[mode];
  const papers = [1, score, 0, 0];
  const valid = papers.filter(s => s !== null);
  const sum = valid.reduce((a, b) => a + b, 0);
  const mean = sum / valid.length;
  const gap = 1 - mean;
  const {coach,mark}=useCoaching('j5',[mode === 1, mode === 4],{mode,mean,gap},journeyGuide);
  return <Bench hint="A、B、C、D 是四份答卷。只改 B 的处理方式，看看 A 比平均分高多少。"
    onReset={() => setMode(0)}>
    {coach}
    <div className="exp-papers">
      {papers.map((n, i) => <div key={i} className={'exp-paper' + (i === 1 ? ' exp-rust' : '')}>
        <span>{'ABCD'[i]} 卷</span>
        <b>{n ?? '？'}</b>
        <small>{i === 1 ? stamp : '原分'}</small>
      </div>)}
    </div>
    <Options aim="rule" label="B 卷的处理规则" items={grading.map(rule => rule.label)} value={mode} onChange={setMode}/>
    <div className="exp-board">
      <Meter label={'平均分 ' + sum + ' ÷ ' + valid.length} value={mean} display={score === null ? '1/3' : mean}/>
      <Meter label="A 减平均分" value={gap} display={score === null ? '2/3' : gap}/>
    </div>
    <Note><b>{grading[mode].label}</b>　{note}</Note>
    {children}
    {mark}
  </Bench>;
}

function Ratio({label, n, total}) {
  const percent = Math.round(n / total * 1000) / 10;
  return <div className="exp-ratio">
    <span>{label}</span><span>{n} ÷ {total}</span><b>{percent}%</b>
  </div>;
}

// 6. Recovering a record changes the evidence, never the number of attempts.
function Evaluation({children}) {
  const [successes, setSuccesses] = useState(60);
  const [failures, setFailures] = useState(20);
  const known = successes + failures;
  const missing = 100 - known;
  const {coach,mark}=useCoaching('j6',[missing === 0],{successes,failures,known,missing},journeyGuide);
  return <Bench hint="每格代表一趟船。点下面的按钮，模拟找回 5 条成功或失败的记录。"
    onReset={() => {setSuccesses(60); setFailures(20);}}>
    {coach}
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
    <div className="exp-options" data-aim="recover">
      <button type="button" className="exp-choice" disabled={!missing} onClick={() => setSuccesses(successes + 5)}>补回 5 条成功</button>
      <button type="button" className="exp-choice" disabled={!missing} onClick={() => setFailures(failures + 5)}>补回 5 条失败</button>
    </div>
    <div className="exp-board">
      <Ratio label="全部里已成功" n={successes} total={100}/>
      <Ratio label="有结果的成功率" n={successes} total={known}/>
      <Ratio label="判定覆盖率" n={known} total={100}/>
    </div>
    <Note>{missing
      ? <>还有 {missing} 趟没消息。假设它们全部失败或全部成功，最终成功率就会在 <b>{successes}% 到 {successes + missing}%</b> 之间。</>
      : <>100 趟都有了结果，覆盖率达到 100%。不管用哪一行算成功率，结果都是 <b>{successes}%</b>。补回的是原有记录，小船没有重新学过。</>}
    </Note>
    {children}
    {mark}
  </Bench>;
}

const experiments = [Lookout, Logbook, Learn, Bridge, Grading, Evaluation];

export default function Experiment({id,children}) {
  const Lab = experiments[id - 1];
  return Lab ? <Lab>{children}</Lab> : null;
}
