import StudyResult from '../StudyResult';
import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon} from '../common';
import {recordAttempt} from '../learning';
import {boatPath,activities} from './route';
import {capacity,learn,samples,speed,incident,gradeIncident} from './model';

const ordinals=Array.from({length:16},(_,i)=>i+1);
const serial=n=>'B03-'+String(n).padStart(2,'0');
const percent=x=>(100*x).toFixed(1)+'%';

function Pick({label,options,value,change}){
  return <div className="vo-pick" role="group" aria-label={label}>
    <b>{label}</b>
    <div>{options.map(([id,text])=>
      <button type="button" key={id} aria-pressed={value===id} onClick={()=>change(id)}>{text}</button>)}</div>
  </div>;
}
function NumberBox({label,value,change}){
  return <label className="vo-number">{label}
    <input type="number" inputMode="numeric" min="0" step="1" value={value} onChange={e=>change(e.target.value)}/>
  </label>;
}
function Check({children='提交判断',ready,judge}){
  return <button type="button" className="arl-btn vo-check" disabled={!ready} onClick={judge}>{children} <Icon name="arrow" size={16}/></button>;
}

function Ferry({send}){
  const [paths,set]=useState([]);
  const ok=(p,i)=>p===(i===0?'turn':'go');
  const complete=paths[0]&&paths[1],pass=complete&&paths.every(ok);
  return <>
    <p>你来掌舵。给两种水面各选一次方向，让两趟都拿到正分。</p>
    {['前方有礁石','水面开阔'].map((name,i)=><div className="vo-river" key={name}>
      <svg viewBox="0 0 300 60" role="img" aria-label={name+(paths[i]?(ok(paths[i],i)?'，得一分':'，扣一分'):'')}>
        <path d="M0 34 Q50 21 100 31T200 32T320 34 M0 45 Q60 33 120 41T220 39T315 47" fill="none" stroke="currentColor" opacity=".25"/>
        {!i&&<path d="M130 38 142 17 151 25 160 15 176 38Z" fill="currentColor" opacity=".65"/>}
        {paths[i]&&<path d={paths[i]==='go'?'M31 32H281':'M31 32C115 32 83 4 150 4S195 32 281 32'} stroke={ok(paths[i],i)?'currentColor':'var(--red)'} fill="none" strokeDasharray="5 3" strokeWidth="2.5"/>}
        <path d="M7 30h39l-9 8H15ZM25 5 25 28H12ZM27 10 37 28H27Z" fill="currentColor"/>
        <circle cx="283" cy="32" r="5" fill="var(--red)"/>
      </svg>
      <Pick label={name+(paths[i]?(ok(paths[i],i)?'　+1 分':'　−1 分'):'')} options={[[ 'go','直行'],['turn','绕行']]}
        value={paths[i]} change={p=>set(prev=>Object.assign([...prev],{[i]:p}))}/>
    </div>)}
    <Check ready={complete} judge={()=>send(pass,pass?'有礁石就绕行，开阔就直行。你刚给出了两条正确记录，但小船还得靠很多次反馈自己学会。':'看看哪一趟得了负分。两种路况的最佳方向不同。')}>交出两条记录</Check>
  </>;
}

function Mill({send}){
  const [duplicate,repeat]=useState(''),[missing,skip]=useState('');
  const ids=[4,1,14,8,3,9,15,11,1,13,7,12,6,16,10,5];
  const select=(label,value,change)=><label className="vo-number">{label}
    <select value={value} onChange={e=>change(e.target.value)}>
      <option value="">选编号</option>{ordinals.map(n=><option key={n}>{serial(n)}</option>)}
    </select></label>;
  const pass=duplicate===serial(1)&&missing===serial(2);
  return <>
    <p>应收 B03-01 到 B03-16 各一份。下面按收到顺序排，点一个编号，找出所有同号回信。</p>
    <div className="vo-tickets">{ids.map((n,i)=>
      <button type="button" key={i} aria-pressed={duplicate===serial(n)} onClick={()=>repeat(serial(n))}>{serial(n)}</button>)}</div>
    {select('疑似重复',duplicate,repeat)}
    {select('缺了哪一趟',missing,skip)}
    <Check ready={duplicate&&missing} judge={()=>send(pass,pass?'16 行只有 15 个不同编号。核对 B03-01 的两份内容，再按 B03-02 查原件，补齐后还要看版本。':'按编号从 01 数到 16。重复的会亮两格，缺少的不会出现在回信中。')}>核对名单</Check>
  </>;
}

function Kiln({send}){
  const [len,length]=useState(32),[n,set]=useState(12),[rounds,count]=useState('');
  const {pages,free,used,max}=capacity(len,n);
  const pass=n===max&&Number(rounds)===Math.ceil(16/max);
  return <>
    <p>换一张更大的显卡试算。32 页中已用 8 页，每页装 16 格。把航行簿加到 <strong>33 格</strong>，找出同时容得下的最多船数。</p>
    <Pick label="每艘航行簿长度" value={len} change={length} options={[[32,'32 格'],[33,'33 格']]}/>
    <div className="vo-pages" aria-hidden="true">{Array.from({length:free},(_,i)=><i key={i} className={i<used?'used':''} style={{opacity:Math.floor(i/pages)%2 ? .65 : 1}}/>)}</div>
    <label className="vo-slider">同时出发 <b>{n}</b> 艘
      <input type="range" aria-label="同时出发的船数" min="1" max="16" value={n} onChange={e=>set(+e.target.value)}/>
    </label>
    <p aria-live="polite" className={used>free?'vo-red':''}>{pages} 页 × {n} 艘 = {used} 页，{used>free?'超出 '+(used-free):'还剩 '+(free-used)} 页。</p>
    <NumberBox label="跑完 16 趟最少几轮" value={rounds} change={count}/>
    <Check ready={len===33&&rounds} judge={()=>send(pass,pass?'33 格要领 3 页。24 页最多同时开 8 艘，两轮就能收齐 16 趟。':n!==max?'让最后一艘刚好装下，再多一艘就超出。':'16 除以每轮能跑的趟数，余下的也要再开一轮。')}/>
  </>;
}

function Gate({send}){
  const [id,mark]=useState(),[fix,set]=useState();
  const pass=id===3&&fix==='restore';
  return <>
    <p>第 3 批要求 v2。这里是其中四条回信，点出混进来的旧版。其余 12 条已通过。</p>
    <Pick label="编号 · 实际使用的版本" value={id} change={mark}
      options={[2,2,1,2].map((v,i)=>[i+1,serial(i+1)+' · v'+v])}/>
    {id&&<><p className="vo-note">查询出发记录 · {serial(id)} 有已核验的 v2 原件{id===3?'，当前回信来自旧副本':'，和当前回信一致'}。</p>
      <Pick label="如何处理旧副本" value={fix} change={set} options={[['rename','把标签改成 v2'],['restore','隔离旧副本，取回 v2 原件'],['keep','两份都收']]}/></>}
    <Check ready={id&&fix} judge={()=>send(pass,pass?'B03-03 旧副本用的是 v1。拿回经过核对的 v2 原件，按原编号只收一次。如果没有原件，才需要用 v2 重采。':id!==3?'核对实际版本，找出偏离 v2 的那行。':'改标签不会改变作答过程。先检查有没有正确版本的原件。')}/>
  </>;
}

function Lake({send}){
  const [step,run]=useState(0),[rate,setRate]=useState(1),[why,choose]=useState();
  const row=learn(step,rate).at(-1);
  return <>
    <p>点「再跑一批」，看看两条概率怎样变化。跑满 8 批后切到「暂停更新」，对照从第一批起就不学习的结果。</p>
    <Pick label="策略" value={rate} change={setRate} options={[[1,'按得分更新'],[0,'暂停更新']]}/>
    <div className="vo-note" aria-live="polite">
      <b>第 {step} / 8 批{step?'　·　本批走对 '+row.hits+' / 16 趟':''}</b>
      {[['有礁石时绕行',row.rock],['开阔时绕行',row.open]].map(([label,p])=>
        <div className="vo-meter" key={label}>{label}<span><i style={{width:percent(p)}}/></span>{percent(p)}</div>)}
      固定试题　<strong>{row.test} / 256</strong>（原先 136）
    </div>
    <div className="vo-actions">
      <button type="button" disabled={step===8} onClick={()=>run(step+1)}>再跑一批</button>
      <button type="button" disabled={step===8} onClick={()=>run(8)}>跑完八批</button>
      <button type="button" onClick={()=>run(0)}>回到起点</button>
    </div>
    <p>评估用同一组 256 次试航，分数不回传给训练。暂停更新时只试航，偏好值保持不变。</p>
    <Pick label="跑完八批，怎样验证它学会了看路况？" value={why} change={choose}
      options={[[1,'最后一批得分高就够了'],[2,'遇礁更爱绕行、开阔更少绕行，固定试题也进步'],[3,'两种水面都更爱绕行']]}/>
    <Check ready={step===8&&why} judge={()=>send(why===2,why===2?'按得分更新后，固定试题从 136 次答对增至 220 次。只试航不更新仍是 136 次。这是一次固定条件对照。':'分别看看两条绕行概率，再比同一套试题。单批分数会波动。')}/>
  </>;
}

function Bamboo({send}){
  const [action,choose]=useState(),[receipt,decide]=useState();
  const pass=action==='lookup'&&receipt==='original';
  return <>
    <p>模拟仓库原有 20 份补给。B03-02 发出领货请求，3 秒没收到回信。目标是只扣 1 份，并拿到有效单据。</p>
    <Pick label="你先做什么" value={action} change={x=>{choose(x);decide();}} options={[['retry','换新单号再领一次'],['lookup','按原单号查仓库'],['ignore','把超时记成失败']]}/>
    {action&&<><p className="vo-note" role="status">{action==='lookup'?'仓库有原单，已出库 1 份。库存 19，回信途中丢失。':action==='retry'?'新旧两笔都已扣货。库存 18，产生重复操作。':'系统显示失败，仓库实际仍扣了 1 份。'}</p>
      <Pick label="用哪一张单据入账" value={receipt} change={decide} options={[['original','取回原单据一次'],['new','再开一张单据']]}/></>}
    <Check ready={action&&receipt} judge={()=>send(pass,pass?'按同一编号取回单据，库存 19。重试工具前，要查操作是否已经发生。':'想办法让库存只从 20 变成 19，发货和回信是两件事。')}/>
  </>;
}

function Tower({send}){
  const [version,load]=useState(),[batch,resume]=useState('');
  const pass=version===4&&+batch===5;
  return <>
    <p>断电后发现三份存档。选最新、完整、校验通过且已提交的一份，尽量少重跑。</p>
    <Pick label="可见的存档" value={version} change={load}
      options={[[3,'v3 · 完整，校验通过，已提交'],[4,'v4 · 完整，校验通过，已提交'],[5,'v5 · 少了抽签状态，未提交']]}/>
    {version&&<div className="vo-note">{version===5?'无法核对完整性。':<>恢复后已有 {16*version} 条训练记录。还要再收 {128-16*version} 条。</>}</div>}
    <NumberBox label="从第几批开始采样" value={batch} change={resume}/>
    <Check ready={version&&batch} judge={()=>send(pass,pass?'用 v4 从第 5 批继续。最后把第 5 至 8 批的动作、奖励和参数与连续运行逐项比较。':version!==4?'先排除不完整的存档，再取最近的一份。':'存档包含刚学完的那一批。下一批才是尚未学习的。')}/>
  </>;
}

function Peak({send}){
  const [id,set]=useState(),[rate,count]=useState('');
  const result=speed(samples[0].times,samples[1].times,128);
  const pass=id===1&&+rate===result.after;
  return <>
    <p>以下是教学计时，单位毫秒。目标是处理同一批 128 条，输出不变，用时更短。每组取三次的中间值。</p>
    <div className="vo-bench">{samples.map((row,i)=>
      <div key={row.name}><b>{row.name}</b><span>{row.times.join(' / ')}</span>
        <small>有效 {row.valid} / {row.size}　·　{!row.same?'结果有差异':i===3?'只核过前半段':'全部一致'}</small></div>)}</div>
    <Pick label="哪一组能证明提速" value={id} change={set} options={[[1,'甲'],[2,'乙'],[3,'丙']]}/>
    <p>每秒有效条数 = 有效条数 × 1000 ÷ 中位毫秒数。</p>
    <NumberBox label="新方案每秒有效条数" value={rate} change={count}/>
    <Check ready={id&&rate} judge={()=>send(pass,pass?'甲的中位耗时从 100 降至 80 毫秒。每秒从 '+result.before+' 增至 '+result.after+' 条，吞吐提高 25%，耗时减少 20%。':id!==1?'查一查有没有漏交、少测或改变结果。':'把甲的三次耗时从小到大排序，再用中间值算每秒条数。')}/>
  </>;
}

function Audit({send,seed}){
  const [x,set]=useState({});
  const t=incident(seed),batch='B0'+t.batch;
  const field=k=>({value:x[k]??'',change:v=>set(prev=>({...prev,[k]:v}))});
  const enough=['bad','issue','fix','resume','plan','throughput','rollback'].every(k=>x[k]!==undefined&&x[k]!=='');
  return <>
    <p>这次每批只有 4 趟。v{t.version} 已完整提交，之后尚未更新。现在停在第 {t.batch} 批，应收 01 到 04，各一份，实际版本必须是 v{t.version}。</p>
    <div className="vo-log"><b>收到的回信</b>{t.records.map((row,i)=>
      <span key={i}>{row.id}　·　v{row.v}</span>)}</div>
    <Pick label="哪一趟没有合格回信" {...field('bad')} options={ordinals.slice(0,4).map(n=>[batch+'-0'+n,batch+'-0'+n])}/>
    <Pick label="日志显示什么异常" {...field('issue')} options={[['missing','少一行'],['duplicate','重号占位'],['stale','旧版混入']]}/>
    <p>值班交接说明，重号或丢信能在仓库查到正确原件。若实际用了旧模型，则没有新版原件。</p>
    <Pick label="怎样补齐" {...field('fix')} options={[['lookup','核重并查回原件'],['regenerate','隔离并用指定版本重采'],['rename','改写编号和版本']]}/>
    <NumberBox label="载入快照后从第几批继续" value={x.resume??''} change={v=>field('resume').change(v===''?'':+v)}/>
    <div className="vo-divider"/>
    <p>另用完整 128 条测试判分速度。原方案中位耗时 {t.base} 毫秒。新方案有三份报告，数据均为模拟值。</p>
    <Pick label="选一份能证明等量、等质提速的报告" {...field('plan')} options={t.choices.map(row=>
      [row.type,row.time+' 毫秒 · 有效 '+row.valid+'/'+row.total+' · '+(row.matched?'结果一致':row.total===64?'仅测半批':'结果不同')])}/>
    <NumberBox label="每秒有效条数（四舍五入）" {...field('throughput')}/>
    <Pick label="上线后发现一条回信分数变了" {...field('rollback')} options={[['keep','保留新方案再观察'],['stop','暂停使用，隔离这批并退回原方案']]}/>
    <Check ready={enough} judge={()=>send(...gradeIncident(t,x))}>提交交接单</Check>
  </>;
}

const labs={ferry:Ferry,mill:Mill,kiln:Kiln,gate:Gate,lake:Lake,bamboo:Bamboo,tower:Tower,peak:Peak,audit:Audit};
export default function Exercises({id,plan}){
  const [result,set]=useState(),[seed,roll]=useState(()=>id==='audit'?Math.floor(Math.random()*10000):0);
  const feedback=useRef(null),form=useRef(null);
  useEffect(()=>{
    if(!result)return;
    feedback.current?.focus({preventScroll:true});
    feedback.current?.scrollIntoView({block:'nearest'});
  },[result]);
  function restart(){
    set();
    if(result.ok)roll(seed+1);
    requestAnimationFrame(()=>form.current?.scrollIntoView({block:'start'}));
  }
  const Tool=labs[id],audit=id==='audit';
  function send(ok,message,review){
    set({ok,message,review});
    recordAttempt('boat',id,ok,message);
  }
  const next=plan.rows[plan.rows.findIndex(x=>x.id===id)+1];
  const target=next&&!next.record?.last&&plan.next?.record?.last!==false?next:plan.next;
  return <section className="vo-lab" data-lab={id} aria-label={audit?'独立验收':'随船实验'}>
    <h3>{audit?'写一份训练交接单':'动手试一试'}</h3>
    <fieldset ref={form} disabled={!!result}><Tool key={seed} send={send} seed={seed}/></fieldset>
    <div aria-live="polite">
      {result&&<div className={'vo-feedback'+(result.ok?'':' vo-retry')} role="status" ref={feedback} tabIndex={-1}>
        <b>{result.ok?'已通过':'再检查一下'}</b>
        <p>{result.message}</p><StudyResult item={'voyages.'+id}/>
        {result.review&&<Link to={boatPath(result.review)}>回{activities.find(r=>r.id===result.review)?.place}补练 <Icon name="arrow" size={15}/></Link>}
        {result.ok&&<Link className="arl-btn" to={target?.path||plan.path}>
          {target?(target.record?'去复练 · ':'下一站 · ')+(target.place||'独立验收'):plan.code?'接手真实框架':'动手搭建训练系统'} <Icon name="arrow" size={16}/></Link>}
        <button type="button" className="arl-link" onClick={restart}>
          {result.ok?(audit?'换一份工单':'重新做一次'):'修改答案'}</button>
      </div>}
    </div>
  </section>;
}
