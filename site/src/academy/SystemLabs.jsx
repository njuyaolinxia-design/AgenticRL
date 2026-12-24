import React,{useState} from 'react';
import {useCoaching} from './coach/useCoaching';
import {systemsGuide} from './coach/systems';
import {Options,slider} from './StudyTools';
import {schedulePatches,publishSnapshot,auditDispatch} from './SystemLabsModel';
import './SystemLabs.css';

function Experiment({title,reset,children}){
  return <section className="lab-block learn-block system-lab" aria-labelledby="experiment-title">
    <div className="learn-heading">
      <h2 id="experiment-title">实验 · {title}</h2>
      <button type="button" className="arl-link" onClick={reset}>重置实验</button>
    </div>
    {children}
  </section>;
}

function Setting({label,...props}){
  return <div className="system-setting">
    <strong>{label}</strong><Options label={label} {...props}/>
  </div>;
}

// Same three segments and illustrative token IDs as system01.py.
const segments=[
  {text:'请测试 add(2, 3)',ids:[10,11,12],mark:1,hint:'发出测试请求本身就是模型选择的动作。'},
  {text:'预期 5，实际 −1',ids:[30,31,32,33],mark:0,hint:'实际结果来自工具，模型会读到它。'},
  {text:'改为 return a + b',ids:[20,21],mark:1,hint:'根据报错写出修改，这次又轮到模型了。'},
];
export function MaskLab(){
  const [marks,setMarks]=useState([]);
  const [call,setCall]=useState('A-1');
  const matched=call==='A-1';
  const correct=segments.filter((s,i)=>marks[i]===s.mark).length;
  const count=segments.reduce((n,s,i)=>n+(marks[i]===1?s.ids.length:0),0);
  const {coach,mark}=useCoaching('s1',[correct===3 && matched],{segments,marks,call,correct,count},systemsGuide);
  return <Experiment title="给九个词元标来源" reset={()=>{setMarks([]);setCall('A-1');}}>
    {coach}
    <p>AI 正在修加法程序。它请测试工具算 2 加 3，看结果，再改代码。请给三段文字各选一个作者。模型写的标 1，工具返回的标 0。这排标记就叫掩码。</p>
    {segments.map(({text,ids,hint,mark:expected},i)=>{
      const picked=marks[i],wrong=picked!==expected;
      return <div key={text} className="source-segment">
        <div>
          <small>第 {i+1} 段 · {ids.length} 个词元{i===0?' · 请求 A-1':i===1?' · 返回 '+call:''}</small>
          <strong>{text}</strong>
        </div>
        <Options label={'第 '+(i+1)+' 段来源'} value={picked} values={[[1,'模型'],[0,'工具']]}
          set={value=>setMarks(segments.map((s,j)=>j===i?value:marks[j]))}/>
        {picked!==undefined&&<p className={wrong?'source-retry':''}>{wrong?'再试试。':'对了。'}{hint}</p>}
      </div>;
    })}
    <figure className="mask-strip">
      <figcaption>每格代表一小段文字（词元）。上排是编号，下排是你的标记。</figcaption>
      <div>{segments.map(({ids},i)=><div key={i} style={{flex:ids.length}}>
        {ids.map(id=><span key={id}><small>{id}</small><b data-bit={marks[i]}>{marks[i]??'?'}</b></span>)}
      </div>)}</div>
    </figure>
    <Setting label="工具返回的调用编号" value={call} set={setCall}
      values={['A-1','B-1'].map(id=>[id,id])}/>
    <div className="system-reading" role="status">
      <strong>已标对 {correct} / 3 段。你标出了 {count} 个模型动作位置。</strong>
      <p>{!matched?'无法配对。发出的是 A-1，收到的却是 B-1。即使掩码全对，也要先拦下这份记录。':
        correct===3?'9 个词元全部保留，只有 5 个位置直接参与策略损失。把返回编号改成 B-1，看看还能不能交卷。':
        '每点一次，一整段的标记就会改变。问号表示还没选来源。'}</p>
    </div>
    {mark}
  </Experiment>;
}

const stages={gen:'生成',wait:'等候',test:'测试',train:'训练',publish:'发布'};
function TimeRow({label,parts,summary}){
  return <div className="system-time-row">
    <b>{label}</b>
    <div className="system-time-track">
      {parts.map(([stage,from,to])=>to>from&&<span key={stage} data-stage={stage}
        style={{left:from/32*100+'%',width:(to-from)/32*100+'%'}}>
        <span className="sr-only">{stages[stage]}从第 {from} 秒到第 {to} 秒。</span>
      </span>)}
    </div>
    <small>{summary}</small>
  </div>;
}

export function TimelineLab(){
  const [testing,setTesting]=useState('barrier');
  const [slots,setSlots]=useState(4);
  const [card,setCard]=useState('none');
  const [tail,setTail]=useState(8);
  const plan={testing,slots,tail};
  const {rows,train,publish,finish}=schedulePatches({...plan,card});
  const d=rows[3];
  const base=schedulePatches(plan).finish;
  const genGain=base-schedulePatches({...plan,card:'generate'}).finish;
  const trainGain=base-schedulePatches({...plan,card:'train'}).finish;
  const {coach,mark}=useCoaching('s4',[slots===1 && card==='generate', slots===1 && card==='train'],
    {...plan,card,finish,base,genGain,trainGain},systemsGuide);
  return <Experiment title="把新卡放上时间线" reset={()=>{
    setTesting('barrier');setSlots(4);setCard('none');setTail(8);
  }}>
    {coach}
    <p>A 到 D 是四份答案。每个测试位一次只能测一份。切到「交卷即测」，先看哪几份提前测完。再只留 1 个测试位，把新显卡分别给写答案（生成）和用答案学习（训练）。哪种更省时间？</p>
    <Setting label="开测方式" value={testing} set={setTesting}
      values={[['barrier','等齐再测'],['immediate','交卷即测']]}/>
    <Setting label="测试位" value={slots} set={setSlots}
      values={[[4,'4 个'],[2,'2 个'],[1,'1 个']]}/>
    <Setting label="新卡用途" value={card} set={setCard}
      values={[['none','不加卡'],['generate','给生成'],['train','给训练']]}/>
    {slider('D 加卡前的生成用时',tail,setTail,2,8,' 秒')}
    <figure className="system-clock">
      <figcaption>时间从左往右读，每格 8 秒。右侧列出开测和测完的时刻。</figcaption>
      <div className="system-time-key">{Object.entries(stages).map(([key,label])=>
        <span key={key}><i data-stage={key}/>{label}</span>)}</div>
      <div className="system-time-row" aria-hidden="true"><b>秒</b>
        <div className="system-ticks">{[0,8,16,24,32].map(n=><span key={n}>{n}</span>)}</div>
        <small>测试区间</small>
      </div>
      {rows.map(({name,generated,start,end})=><TimeRow key={name} label={name}
        parts={[['gen',0,generated],['wait',generated,start],['test',start,end]]}
        summary={start+'～'+end}/>)}
      <TimeRow label="汇总" parts={[['train',train,publish],['publish',publish,finish]]}
        summary={finish+' 秒完成'}/>
    </figure>
    <div className="system-reading" role="status">
      <strong>第 {finish} 秒发布完{card!=='none'&&'，比同条件不加卡省 '+(base-finish)+' 秒'}。</strong>
      <p>D 在第 {d.generated} 秒交卷，{d.start>d.generated?
        '测试位还在忙，等了 '+(d.start-d.generated)+' 秒才轮到它。':'随即开测。'}
        第 {train} 秒全部测完，再训练 {publish-train} 秒、发布 {finish-publish} 秒。</p>
      <p>保持当前开测方式和测试位，不加卡用 {base} 秒。给生成省 {genGain} 秒，给训练省 {trainGain} 秒。
        {genGain===trainGain?'两种安排用时相同。':genGain>trainGain?'这次给生成更快。':'这次给训练更快。'}</p>
    </div>
    {mark}
    <p className="arl-note">教学假设是新卡能让四份生成用时各减半，或让训练从 6 秒减到 3 秒。测试仍按 A 到 D 的顺序分配，每份占用一个测试位 4 秒。下面的 verl 日志来自另一项任务，不能直接套用这里的秒数。</p>
  </Experiment>;
}

export function PublishLab(){
  const [second,setSecond]=useState(3);
  const [rule,setRule]=useState('rolling');
  const [route,setRoute]=useState(null);
  const [receipt,setReceipt]=useState('ok');
  const snapshot=publishSnapshot(second,rule);
  const dispatched=snapshot.some(r=>r.name===route&&r.open);
  const {coach,mark}=useCoaching('s5',['rolling','together'].map(key=>rule===key && second===3 && route==='甲'),
    {second,rule,route,receipt,snapshot},systemsGuide);
  return <Experiment title="谁能接这笔 v8 请求？" reset={()=>{
    setSecond(3);setRule('rolling');setRoute(null);setReceipt('ok');
  }}>
    {coach}
    <p>甲、乙是两台回答问题的机器，都要从旧版 v7 升到新版 v8。甲在第 2 秒装好，乙在第 5 秒装好。先在第 3 秒派给甲，再改成「两台一起开放」。同一个请求还能发出去吗？</p>
    <Setting label="发布规则" value={rule} set={setRule}
      values={[['rolling','就绪即开放'],['together','两台一起开放']]}/>
    {slider('新请求到达时刻',second,setSecond,0,6,' 秒')}
    <div className="system-replicas">
      {snapshot.map(({name,ready,loaded,open})=><div key={name} className={open?'replica-open':''}>
        <strong>{name} · {loaded?'v8':'v7'}</strong>
        <small>第 {ready} 秒就绪</small>
        <b>{open?'已开放':loaded?'等另一台':'尚未就绪'}</b>
      </div>)}
    </div>
    <Setting label="请求去向" value={route} set={setRoute}
      values={[['甲','派给甲'],['乙','派给乙'],['wait','先排队']]}/>
    {dispatched&&<Setting label="执行端回执" value={receipt} set={setReceipt}
      values={[['ok','实报 v8'],['old','实报 v7'],['missing','漏记版本']]}/>}
    <div className="system-reading" role="status">
      <strong>{auditDispatch(snapshot,route,receipt)}</strong>
      <p>{dispatched?'回执就是机器用完模型后发回的记录。试着改一下回执，看看实际用的版本和要求的版本是否一致。':
        rule==='together'?'第 5 秒才一次性开放两台。这里的原子切换指新请求同时看到两台可用，两个副本可以先后装好。':
        '假设两台都有空位。只有已经装好 v8 并回报就绪的副本可以接单。'}</p>
    </div>
    {mark}
    <p className="arl-note">每次操作都从头重演一个新请求，放行后立即开始生成。排队只展示当下的决定。试试把时刻拖到第 1 秒和第 6 秒，核对两个副本的变化。</p>
  </Experiment>;
}
