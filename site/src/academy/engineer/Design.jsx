import React,{useEffect,useState} from 'react';
import {assess,briefs,contrast,design,designReport,emptyDrill,layouts,leads,restoreDraft,starter,storageKey} from './design.js';
import './Design.css';

function Cluster({layout}){
  const spread=layout==='split';
  return <div className="arch-machines" aria-label="两台机器的分工">
    {['甲','乙'].map((name,i)=><div key={name}>
      <b>{name}机</b>
      {Array.from({length:4},(_,n)=>{
        const train=spread?n<2:i===0;
        return <span key={n} data-train={train}>{train?'训':'写'}</span>;
      })}
    </div>)}
  </div>;
}

function Schedule({plan}){
  const {target,seconds,rows,lag}=plan;
  return <div className="arch-schedule">
    <div className="arch-stats">
      <div data-warn={seconds>target.seconds}>完成六批 <strong>{seconds} 秒</strong></div>
      <div data-warn={lag>target.lag}>最多落后 <strong>{lag} 版</strong></div>
    </div>
    <figure aria-label="生成与训练时间线，数字代表批号，逐批明细见下方">
      {['写与判','训与发'].map((name,index)=><div className="arch-lane" key={name} aria-hidden="true">
        <span>{name}</span><div>{rows.map(({id,start,ready,train,end})=>{
          const [left,right]=index?[train,end]:[start,ready];
          return <b key={id} style={{left:100*left/seconds+'%',width:100*(right-left)/seconds+'%'}}>{id}</b>;
        })}</div>
      </div>)}
      <figcaption>数字是批号，空白是等待。上下对齐的色块表示两边在同时工作。全图从 0 到 {seconds} 秒。</figcaption>
    </figure>
    <details>
      <summary>逐批查时间和版本</summary>
      <p>每批写答案时记下模型版本。训练开始时，用当前版本减去作答版本。若时间相同，先发布再读。</p>
      <ol className="arch-trace">
        {rows.map(r=><li key={r.id} data-warn={r.lag>target.lag}>
          <b>第 {r.id} 批 · 落后 {r.lag} 版</b>
          <span>{r.start}–{r.ready} 秒，用 v{r.version} 作答并判分</span>
          <span>{r.train}–{r.end} 秒，从 v{r.id-1} 训练到 v{r.id}</span>
        </li>)}
      </ol>
    </details>
  </div>;
}

function Drill({plan,drill,edit}){
  return <>
    <p>第 {plan.rows[2].end} 秒，第 3 步刚发布模型，存档还没写完，训练机重启了。生成端已领走第 4 批。现在要恢复模型、优化器、随机状态和题号位置。</p>
    <ul className="arch-log">
      <li>第 1 步　4 / 4 份　已提交</li>
      <li>第 2 步　4 / 4 份　已提交</li>
      <li>第 3 步　3 / 4 份　未提交</li>
    </ul>
    <p><b>最多重做一次更新。</b>每批按顺序用 8 道题，第一批是第 1 到 8 题。题号不能重复，也不能跳过。</p>
    <div className="eng-grid">
      <label className="eng-input">从哪一步的存档恢复？
        <select name="arch-save" value={drill.save} onChange={e=>edit('save',e.target.value)}>
          <option value="">选一份存档</option>
          {[1,2,3].map(n=><option key={n} value={n}>第 {n} 步</option>)}
        </select>
      </label>
      <label className="eng-input">恢复后从第几题开始？
        <input name="arch-first" type="text" inputMode="numeric" autoComplete="off" placeholder="填写 1 到 48" maxLength={3}
          value={drill.first} onChange={e=>edit('first',e.target.value)}/>
      </label>
    </div>
    <fieldset className="eng-options arch-options">
      <legend>旧任务的第 4 批晚到了，怎么处理？</legend>
      {[['merge','只看版本差，合格就放进新队列'],['retire','隔离旧任务的回信，按新运行编号重新发题']].map(([value,label])=>
        <button key={value} type="button" data-arch={value} aria-pressed={drill.queue===value} onClick={()=>edit('queue',value)}>{label}</button>)}
    </fieldset>
    <p className="eng-muted">本题重启固定用 5 秒。重新写题从空队列开始，慢题仍要 16 秒。正常期限只考核没有故障的一轮。</p>
  </>;
}

export default function Design({onGrade}){
  const [config,setConfig]=useState(starter);
  const [drill,setDrill]=useState(null);
  const [passed,setPassed]=useState(null);
  const [baseline,remember]=useState(null);
  const [note,setNote]=useState('');
  const [storage,setStorage]=useState('loading');
  useEffect(()=>{
    try{
      setConfig(restoreDraft(window.localStorage.getItem(storageKey)));
      setStorage('ready');
    }catch{setStorage('blocked');}
  },[]);
  useEffect(()=>{
    if(storage!=='ready')return;
    try{window.localStorage.setItem(storageKey,JSON.stringify(config));}
    catch{setStorage('blocked');}
  },[config,storage]);

  const plan=design(config);
  const {target,memory,rounds,network,trainSeconds,issue}=plan;
  const {brief,layout,micro,lead}=config;
  function change(field,value){
    if(field==='brief')remember(null);
    setConfig({...config,[field]:value});
    setDrill(null);setPassed(null);
  }
  function edit(field,value){
    setDrill({...drill,[field]:value});
    setPassed(null);
  }
  function submit(){
    const result=assess(config,drill);
    setPassed(result.ok?result:null);
    onGrade(result.ok,result.summary);
  }
  return <div className="arch-lab">
    <section className="eng-block">
      <h3>一 · 定目标，画出你的训练系统</h3>
      <p>把加法助手从两张卡扩大到两台机器，每台四张卡。四卡写答案，另外四卡一起训练。每批 8 题，每题写两份，共 16 份。用六批做六次更新。</p>
      <label className="eng-input">你接受哪项委托？
        <select name="arch-brief" value={brief} onChange={e=>change('brief',e.target.value)}>
          {Object.entries(briefs).map(([key,item])=><option key={key} value={key}>{item.title}</option>)}
        </select>
      </label>
      <p className="eng-note">平时限时 <b>{target.seconds} 秒</b>。{target.lag?'答案最多落后 1 版。':'每批都得用训练开始前的最新版作答。'}每张卡有 <b>24 GB</b>。下方是教学推演，所有耗时和用量均为题设。</p>
      <div className="eng-grid">
        <label className="eng-input">训练卡放在哪儿？
          <select name="arch-layout" value={layout} onChange={e=>change('layout',e.target.value)}>
            {Object.entries(layouts).map(([key,name])=><option key={key} value={key}>{name}</option>)}
          </select>
        </label>
        <label className="eng-input">每张训练卡一轮学几份？
          <select name="arch-micro" value={micro} onChange={e=>change('micro',Number(e.target.value))}>
            {[1,2,4].map(n=><option key={n} value={n}>{n} 份</option>)}
          </select>
        </label>
      </div>
      <Cluster layout={layout}/>
      <p className="arch-path">接题 → 调加法工具 → 写最终答案 → 判分 → 整批训练 → 发布新模型供后续作答</p>
      <p>每张生成卡用 20 GB。训练卡固定用 12 GB，每份再用 4 GB，另留 2 GB 余量。</p>
      <div className="arch-budget" data-warn={memory>24} role="status">
        <b>每张训练卡　12 + 4 × {micro} + 2 = {memory} GB</b>
        <span>{memory>24?'超出 '+(memory-24)+' GB，先减小每轮份数。':'装得下。4 张卡 × 每轮 '+micro+' 份 × '+rounds+' 轮 = 16 份。'}</span>
      </div>
    </section>
    <section className="eng-block">
      <h3>二 · 安排作答和训练的先后</h3>
      <p>同步时，写完一批要等这批训练完才能接新题。提前一批，就是训练第 1 批时能写第 2 批。若能提前两批，第 1 批训练结束前就可以开写第 3 批。</p>
      <p>每完成一次更新，版本号加 1。假如第 2 批用 v0 作答，轮到它训练时已发布 v1，这批答案就落后 1 版。</p>
      <label className="eng-input">生成端最多能提前多少？
        <select name="arch-lead" value={lead} onChange={e=>change('lead',Number(e.target.value))}>
          {leads.map((title,i)=><option key={i} value={i}>{title}</option>)}
        </select>
      </label>
      <p>写和判一批用 8 秒。第 3 批遇上慢题，要 16 秒。四张训练卡每批只在最后交换一次结果，放同一台用 1 秒，分两台用 5 秒。</p>
      <p className="eng-muted">训练和发布一批共 <b>{trainSeconds} 秒</b>，包括固定开销 3 秒、{rounds} 轮各 2 秒和通信 {network} 秒。两边各自按顺序工作，等到上一批训练结束且本批判完才开始训练。</p>
      {!!plan.rows.length&&<Schedule plan={plan}/>}
      <p className="eng-note" role="status">{issue||'正常运行达标。可换一套配置比较，或直接进入故障演练。换配置要重新演练。'}</p>
      <div className="arch-compare">
        <p>想知道这项改动值不值？先记下能跑起来的配置，再只改一项。换委托会清除对照。</p>
        <button type="button" className="eng-action" data-arch="baseline" disabled={!plan.rows.length}
          onClick={()=>remember(config)}>{baseline?'用当前方案替换对照':'记下当前方案作对照'}</button>
        {baseline&&<p role="status">{contrast(baseline,config)}</p>}
      </div>
      <details><summary>怎样找到不同的合格方案？</summary>
        <p>每次只改一项。试试把训练卡集中到一台，再观察每轮从 2 份改为 1 份后显存与时间的变化。放宽提前量也要看版本，写得越早，等到训练时可能越旧。</p>
        <p>本题生成和训练使用独立资源，忽略额外排队及存档开销。真机还需实测数据传输、权重分发、显存峰值和答题正确率。版本差合格也要验证学习效果。</p>
      </details>
    </section>
    <section className="eng-block">
      <h3>三 · 让训练机重启一次</h3>
      {!drill?<><p>{issue?'先把正常时间、版本差和显存都调到要求内。':'现在模拟一次故障，看看哪些工作要重做。'}</p>
        <button type="button" className="eng-action" data-arch="crash" disabled={!!issue} onClick={()=>setDrill(emptyDrill)}>模拟训练机重启</button></>:
        <><Drill plan={plan} drill={drill} edit={edit}/>
          <label className="arch-comment">交接备注（选填，仅写入下载的设计书）
            <textarea value={note} rows={3} maxLength={300} onChange={e=>setNote(e.target.value)}
              placeholder="我为什么这样放卡？如果正确率下降，我会先检查什么？"/>
          </label>
          <button type="button" className="eng-submit" data-arch="submit" disabled={!!passed} onClick={submit}>验收架构与恢复方案</button>
          {passed&&<div className="arch-finish" role="status">
            <b>重启这轮共 {passed.elapsed} 秒</b>
            <p>故障前 {plan.rows[2].end} 秒，恢复 5 秒，再跑第 3 到 6 批用 {passed.replay.at(-1).end} 秒。第 3 步重算一次，没有漏题。</p>
            <a className="arl-btn" download="rl-design.md" href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(designReport(config,drill,note,baseline))}>下载我的架构设计书</a>
          </div>}
        </>}
      <p className="eng-muted">{storage==='blocked'?'浏览器未允许保存草稿，请及时下载设计书。':'只在本机保留四项配置。离开前请下载设计书，演练答案与备注不保留。'}</p>
    </section>
  </div>;
}
