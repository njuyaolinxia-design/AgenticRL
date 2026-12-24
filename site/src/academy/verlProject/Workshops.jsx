import React,{useEffect,useState} from 'react';
import {Icon} from '../common';
import {requests,received,inspect,repair,keyFor,assessSpeed,phases,runs,compare,measureLookup} from './bench.js';
import {train,reference,pct} from './training.js';
import {useProjectCoach} from './ProjectCoach';
import {repairGuide,speedGuide,buildGuide} from './workshopGuide';

function Feedback({error,children}){
  return <div className="vp-message" data-failed={!!error} role="status">
    <b>{error?'再查一下':'验收通过'}</b>{error||children}
  </div>;
}

function Choices({legend,value,options,change,id}){
  return <fieldset className="vp-choices" data-field={id}>
    <legend>{legend}</legend>
    {options.map(([v,text])=><button type="button" key={v} data-value={v} aria-pressed={v===value}
      onClick={()=>change(v)}>{text}</button>)}
  </fieldset>;
}

export function Repair({onSubmit}){
  const [duplicate,dupe]=useState('');
  const [missing,miss]=useState('');
  const [action,act]=useState('');
  const [out,set]=useState(null);
  const [show,mark]=useState(false);
  const [archive,open]=useState(false);
  const ok=out&&!out.error;
  const ledger=ok?out.restored:received;
  const info=inspect(ledger);
  const {coach,submit:notify}=useProjectCoach('repair',{duplicate,missing,action,out,show,archive},repairGuide,onSubmit);
  function submit(){
    const result=repair({duplicate,missing,action});
    set(result);notify(!result.error,result.error);
  }
  return <>
    <p>8 道题，每题试 2 次。明明收到了 16 行回信，训练程序却在等。现在你值班，先找出哪一次尝试没有回来。</p>
    <div className="vp-callout"><b>先认编号</b>　A 和 B 都在算 17 + 51。两次尝试要各有一份回信。
      <code>A:2:0:1</code> 依次表示请求 A、第 2 轮、本轮第 0 号工具、第 1 次执行。本例后三项相同，下面只显示首字母。</div>
    {coach}
    <section className="vp-panel">
      <div className="vp-row"><h3>查收发记录</h3><small>教学日志 · 第 1 步</small></div>
      <div className="vp-row"><b>发出 · 16 次</b><button type="button" data-aim="count" className="arl-link" aria-pressed={show} onClick={()=>mark(!show)}>{show?'隐藏计数':'按编号数一数'}</button></div>
      <div className="vp-ledger">{requests.map(id=>{
        const n=ledger.filter(v=>v===id).length;
        return <span key={id} data-error={show&&n!==1}>{id}{show&&<small>×{n}</small>}</span>;
      })}</div>
      <b>收到 · {ledger.length} 行</b>
      <div className="vp-ledger">{ledger.map((id,i)=>
        <span key={i} data-error={show&&info.duplicate.includes(id)}><small>{i+1}</small>{id}</span>)}</div>
      <p>按编号去重后有 <strong>{info.unique}</strong> 份。先后顺序可以变，每个编号都要能对上。</p>
      <details onToggle={e=>{if(e.currentTarget.open)open(true);}}>
        <summary data-aim="archive">查执行端的原始回执</summary>
        <code>returned A:2:0:1 sum=68</code><br/><code>returned B:2:0:1 sum=68</code>
        <p>执行端保存了两份原件。再对比接收表，故障发生在工具算完之后、训练收齐之前。</p>
      </details>
    </section>
    <h3>怎样修好这批数据？</h3>
    <div className="vp-inputs">{[['duplicate','重复的编号',duplicate,dupe],['missing','缺少的编号',missing,miss]].map(([name,label,value,save])=>
      <label key={name}>{label}<select value={value} name={name} onChange={e=>{save(e.target.value);set(null);}}>
        <option value="">请选择</option>{requests.map(v=><option key={v}>{v}</option>)}</select></label>)}</div>
    <Choices legend="决定下一步" id="repair" value={action} change={value=>{act(value);set(null);}} options={[
      ['zero','删除重复行，给缺席的尝试填 0 分'],['restore','保留一份原件，按缺少的编号取回另一份'],['repeat','删除所有记录，重新执行 16 次工具']]} />
    {!archive&&!ok&&<p className="vp-hint">提交前，请展开上面的原始回执，确认工具有没有执行。</p>}
    <button type="button" className="arl-btn vp-submit" onClick={submit} disabled={!duplicate||!missing||!action||(!archive&&!ok)||!!ok}>应用修复并核对</button>
    {out&&<Feedback error={out.error}>去掉重复的 {keyFor(duplicate)}，取回 {keyFor(missing)}。现在 16 个编号各有一条记录。
      <p>注意，工具算对不等于模型答对。A 最后写了 68，B 把结果抄成了 69。只有核对最终答案后，才能分别给 1 分和 0 分。</p></Feedback>}
    <details className="vp-extra"><summary>线上也能直接去重吗？</summary>
      <p>这里模拟的是相同回执被重复转发。若两个同号回执的内容不同，先隔离并核查。如果没有原始回执，不能推断操作未执行。付款、写文件这类动作尤其不能盲目重试。</p>
      <p>这里的编号与档案是教学脚本增加的观测数据。真实工具链要把标识从派发一直传到结果写入处，不能假设框架日志已含这些字段。</p>
    </details>
  </>;
}

function Microbench(){
  const [rows,setRows]=useState([]);
  const [busy,start]=useState(false);
  const [error,setError]=useState(false);
  useEffect(()=>{
    if(!busy)return;
    if(rows.length===6){start(false);return;}
    const timer=setTimeout(()=>{
      try{
        const row={};
        for(const mode of rows.length%2?['index','scan']:['scan','index']){
          row[mode]=measureLookup(mode);
        }
        setRows(old=>[...old,row]);
      }catch{setError(true);start(false);}
    },20);
    return ()=>clearTimeout(timer);
  },[busy,rows]);
  const median=key=>{
    const times=rows.map(row=>row[key]).sort((a,b)=>a-b);
    return (times[2]+times[3])/2;
  };
  return <details className="vp-extra">
    <summary>加练 · 用这台设备实测一次查找优化</summary>
    <p>取 16 个已核对的唯一编号，打乱回执次序。旧方法每找一个都从头查，新方法先建一张按编号查找的表。建表也计时。先做去重和冲突检查，不能直接用后到的值覆盖原件。</p>
    <pre><code>{'// 原来，每次都找一遍\nids.map(id => rows.find(r => r[0] === id)[1])\n// 改后，先建索引\nconst index = new Map(rows)\nids.map(id => index.get(id))'}</code></pre>
    <button type="button" className="arl-btn" data-op="benchmark" disabled={busy} onClick={()=>{setError(false);setRows([]);start(true);}}>
      {busy?'交替计时 '+rows.length+' / 6':rows.length?'重新计时':'开始本机计时'}</button>
    <div role="status">
      {error&&<p>两种查找无法完成核对，本次计时作废。</p>}
      {rows.length===6&&(rows.some(r=>!r.index||!r.scan)?<p>设备计时精度不足，无法可靠比较。可以在电脑端查看 Python 报告。</p>:<>
        <div className="vp-compare"><div>逐条扫描<b>{median('scan').toFixed(2)} μs</b></div>
          <div>含建表查找<b>{median('index').toFixed(2)} μs</b></div></div>
        <p>本机每批查找耗时，单位为微秒。每轮 2,000 批，6 轮取中位数。两版返回的结果一致。{median('index')<median('scan')?'这次建表后更快。':'这次建表没有节省时间，16 份的小批量未必值得建表。'}这里只测浏览器的查找开销，不能外推到双卡训练。</p>
      </>)}
    </div>
  </details>;
}

export function Speed({onSubmit}){
  const [run,pick]=useState(0);
  const [answers,change]=useState({bottleneck:null,rate:'',gain:'',a:'',b:''});
  const [result,set]=useState(null);
  const [seen,seenRuns]=useState([0]);
  const current=runs[run];
  const inScope=seen.length===3;
  const {coach,submit:notify}=useProjectCoach('speed',{run,answers,result,seen},speedGuide,onSubmit);
  function choose(i){pick(i);seenRuns(old=>old.includes(i)?old:[...old,i]);}
  function field(k,v){set(null);change(a=>({...a,[k]:v}));}
  function submit(){
    const error=assessSpeed(answers);
    set(error);notify(!error,error);
  }
  return <>
    <p>现在每步都能收齐 16 份，能让训练更快吗？先找出最花时间的一段，再试着调小生成引擎每轮能处理的文字片段上限。</p>
    <div className="vp-callout"><b>先约好怎么比</b>　每次跑 6 步，跳过预热的第 1 步和存档、验证的第 6 步。只比第 2～5 步，共 4 × 16 = 64 次尝试。固定题目、设备和模型，只改调度上限。</div>
    {coach}
    <section className="vp-panel">
      <div className="vp-row"><h3>计时对照</h3><small>模拟数据 · 非硬件实测</small></div>
      <div className="vp-switch">{runs.map((r,i)=><button type="button" key={r.id} data-run={r.id} onClick={()=>choose(i)}
        aria-pressed={run===i}>{r.label}<small>{r.budget} 词元</small></button>)}</div>
      <div aria-live="polite">
        <p>三次用时分别为 {current.times.join('、')} 秒。取排在中间的那次，四段合计 {current.median} 秒。</p>
        <div className="vp-time">{current.parts.map((t,i)=><div key={i}><span>{phases[i]}</span>
          <span aria-hidden="true"><i style={{width:(t/6*100)+'%'}}/></span><b>{t} 秒</b></div>)}</div>
        <p>本次收齐 64 份，答对 <strong>{current.correct}</strong> 份。{run===2?'乙是另一个可能的复测结果，用来检查你何时会回滚。':''}</p>
      </div>
      <details><summary>为什么只看这四段？</summary>
        <p>这里按顺序计时，四段互不重叠。真实训练会并行，嵌套的计时不能直接相加。要用整步实际经过的时间作分母，再查时间线看谁在等谁。</p>
        <p>实际配置名是 <code>max_num_batched_tokens</code>。调小可能减少长输入占用，也可能让引擎吃不饱。短加法题甚至可能一直碰不到上限。</p>
      </details>
    </section>
    <Microbench/>
    <Choices id="bottleneck" legend="先查原设置中的哪一段？" value={answers.bottleneck} change={v=>field('bottleneck',v)} options={phases.map((label,i)=>[i,label])}/>
    <p>吞吐就是每秒完成多少次。原设置是 64 ÷ 10 = 6.4 次/秒。提升百分数 =（新吞吐 ÷ 6.4 − 1）× 100。</p>
    <div className="vp-inputs">{[['rate','甲的吞吐（次/秒）'],['gain','比原来提升（%）']].map(([k,label])=>
      <label key={k}>{label}<input name={k} inputMode="decimal" autoComplete="off" value={answers[k]} placeholder="只填数字" onChange={e=>field(k,e.target.value)}/></label>)}</div>
    <p><b>试验规则</b>　64 份都要收齐，答对数至少与原设置持平，吞吐提升至少 10%。两种复测结果分别该怎么办？</p>
    {[['a',runs[1]],['b',runs[2]]].map(([k,r])=><Choices key={k} id={k} value={answers[k]} change={v=>field(k,v)}
      legend={r.label+' · '+r.median+' 秒 · 答对 '+r.correct+' 份'} options={[['keep','保留改动'],['revert','回滚到原设置']]}/>)}
    {!inScope&&<p className="vp-hint">在计时对照中依次查看甲和乙的时间线，再提交。</p>}
    <button type="button" className="arl-btn vp-submit" onClick={submit} disabled={!inScope||result===''||Object.values(answers).some(v=>v===null||v==='')}>检查优化结论</button>
    {result!==null&&<Feedback error={result}>甲每秒完成 {runs[1].rate} 次，耗时减少 20%，吞吐提高 {compare(runs[1]).gain.toFixed(0)}%。乙更快，却少答对 8 份，所以要回滚。
      <p>这组演示只支持本次取舍。真实验收还要对比多次运行的质量、波动、工具成功率和峰值显存。</p></Feedback>}
  </>;
}

function History({run}){
  return <div className="vp-history" aria-live="polite">
    <p>看到回信后，模型照抄结果的概率</p>
    {run.history.map(row=><div key={row.step}>
      <span>第 {row.step} 步</span>
      <span><i style={{width:pct(row.after)}}/></span>
      <b>{pct(row.after)}</b><small>有差异 {row.signal_groups}/8 组</small></div>)}
    <small>每组两份答案。一对一错才有比较信号，同对或同错都不贡献更新。</small>
  </div>;
}

export function Build({onSubmit}){
  const [config,setConfig]=useState({copies:1,reward:'tool'});
  const [job,save]=useState(null);
  const [restart,choose]=useState(0);
  const [error,fail]=useState('');
  const [answer,decide]=useState('');
  const done=job?.phase==='passed';
  function reset(){
    save(null);fail('');choose(0);decide('');
  }
  function field(key,value){reset();setConfig(c=>({...c,[key]:value}));}
  function start(){
    if(config.copies===1){
      fail('每题只有一次尝试，找不到同题的第二份答案做比较。本实验会拦住这批数据。');
      return;
    }
    const step=train(config,1);
    if(!step.history[0].signal_groups){
      save({phase:'flat',run:step});
      fail('工具都算对了，按工具是否成功给分，每组都是两个满分，模型没有学到东西。把判断对象换成最终答案。');
      return;
    }
    save({phase:'first',run:step});fail('');
  }
  function interrupt(){
    const run=train(config,3,job.run);
    // Keep the archive and discard all live trainer state.
    save({phase:'paused',snapshot:JSON.stringify(run)});
  }
  function resume(){
    const snapshot=JSON.parse(job.snapshot);
    if(restart!==snapshot.history.length+1){
      const reason=restart===3?'第 3 步的更新已经写入存档，再做一遍会重复学习。':'第 4 步还没有提交，跳过它会漏掉一批数据。';
      fail(reason);notify(false,reason);return;
    }
    save({phase:'evaluate',run:train(config,6,snapshot)});
    fail('');
  }
  function submit(){
    if(answer!=='policy'){
      const reason=answer==='gpu'?'这一步只测了回答是否正确，没有在双卡上计时。上一步的 25% 来自模拟对照。':
        '两种策略用的是同一个加法工具。模型只在“照抄结果”和“多报 1”之间选择。它究竟学到了什么？';
      fail(reason);notify(false,reason);return;
    }
    save({...job,phase:'passed'});fail('');notify(true,'');
  }
  const paused=job?.phase==='paused';
  const live=paused?JSON.parse(job.snapshot):job?.run;
  const evaluated=job?.phase==='evaluate'||done;
  const {coach,submit:notify}=useProjectCoach('build',{config,job,restart,error,answer,live},buildGuide,onSubmit);
  return <>
    <p>把各环节接起来。现在训练的是一个只有一个参数的小模型。它读到工具回信后，可以照抄，也可以多报 1。初始两种动作各有一半机会。</p>
    <ol className="vp-flow">{['取 8 道题','同题采样','工具回信','检查得分','更新策略','存档复测'].map((s,i)=>
      <li key={s}><span>{i+1}</span>{s}</li>)}</ol>
    <div className="vp-callout">沿用第 2 步补齐的回信。A 和 B 都收到了 68，A 最后写 68，B 写 69。现在需要让模型知道这两份答案有区别。</div>
    {coach}
    {!job||job.phase==='flat'?<>
      <Choices id="copies" legend="每道题尝试几次，才能在同一道题里比较？" options={[[1,'只做 1 次'],[2,'独立做 2 次']]} value={config.copies} change={v=>field('copies',v)}/>
      <Choices id="reward" legend="给 1 分的条件" options={[['tool','工具成功返回'],['answer','最终答案正确']]} value={config.reward} change={v=>field('reward',v)}/>
      <button type="button" className="arl-btn" onClick={start} data-op="train">尝试第一步 <Icon name="arrow" size={17}/></button>
    </>:<div className="vp-row vp-setup"><b>已配置 · 8 题 × 2 份 · 按最终答案判分</b>
      <button className="arl-link" type="button" onClick={reset}>重新搭建</button></div>}
    {live&&<section className="vp-panel">
      <h3>{paused?'训练进程已中断 · 只剩下存档':evaluated?'第 6 步完成':'第一步更新'}</h3>
      <History run={live}/>
      {job.phase==='first'&&<>
        <p>第一步答对 {live.history[0].correct} 份。8 组里有 5 组一对一错，照抄的概率从 50% 增至 {pct(live.probability)}。接下来在第 3 步保存模型，再模拟断电。</p>
        <button type="button" data-op="interrupt" className="arl-btn" onClick={interrupt}>跑到第 3 步，存档并模拟断电</button>
      </>}
      {paused&&<>
        <p>存档里有第 3 步更新后的参数、已处理的 48 次尝试和历史记录。这里按步号设定抽样种子，下一批题也能由步号确定。</p>
        <Choices id="restart" legend="重启后从哪一步开始？" options={[[3,'第 3 步'],[4,'第 4 步'],[5,'第 5 步']]} value={restart} change={v=>{fail('');choose(v);}}/>
        <button type="button" className="arl-btn" onClick={resume} data-op="resume" disabled={!restart}>恢复并跑到第 6 步</button>
      </>}
      {evaluated&&<>
        <p>共处理 {live.attempts} 次尝试。{live.z===reference.z?'续跑与一次跑完的参数完全一致。':'参数与连续运行不同，请复查存档。'}</p>
        <div className="vp-compare">{['训练前','训练后'].map((s,i)=><div key={s}>{s} · 答对<b>{i?live.evaluation.after:live.evaluation.before} / 16</b></div>)}</div>
        <p>这 16 道题没有用于训练。两次测试用同一组随机数，减少抽样对比较的干扰。单次小样本不能代表普遍效果。</p>
        {!done&&<>
          <Choices id="conclusion" legend="可以在报告里写下哪条结论？" options={[['math','模型学会了独立做加法'],['policy','模型更愿意照抄工具算出的结果'],['gpu','真实双卡系统一定会提速 25%']]} value={answer} change={v=>{fail('');decide(v);}}/>
          <button type="button" className="arl-btn vp-submit" onClick={submit} disabled={!answer||live.z!==reference.z}>提交验收</button>
        </>}
      </>}
    </section>}
    {(error||done)&&<Feedback error={error}>你跑完了采样、判分、更新、存档、恢复与复测。下一步可以用 Python 跑出同样的六步，再对照真实的 verl 入口。</Feedback>}
    <details className="vp-extra"><summary>概率真的更新了吗？展开看计算过程</summary>
      <p>用参数 z 控制照抄的概率 p = 1 ÷ (1 + exp(−z))。一开始 z = 0，p = 0.5。每组分数减掉组内均分，再除以样本标准差加 0.000001，得到优势。两份都一样，优势就都是零。</p>
      <p>给照抄记 1，给多报记 0。每次尝试贡献「优势 ×（动作记号 − p）」，取 16 次的平均值作为梯度 g，按 z ← z + 2 × g 更新。第一步 g 约为 0.221。这里使用简化的策略梯度，没有实现大模型训练里的概率比裁剪等机制。</p>
      <p>浏览器和 CPU 脚本共用固定的抽样序列。浏览器里的存档只用于本次模拟，离开页面后会保留已提交的各阶段成绩。实际训练还要保存优化器、数据位置和随机状态等。</p>
    </details>
  </>;
}
