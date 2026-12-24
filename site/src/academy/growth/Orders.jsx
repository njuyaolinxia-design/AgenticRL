import React,{useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon} from '../common';
import {byId} from '../world/regions';
import {orderById} from './route';
import {sets,judges,ledger,dispatch,outage} from './orders.js';
import './Orders.css';

const lessons={
  receipt:['先学回信配对','/systems/1/#lab'],
  capacity:['先学队列积压','/systems/3/#lab'],
  release:['先学断点恢复','/systems/6/#lab'],
};

function NumberBox({name,label,value,edit,placeholder}){
  return <label className="go-number">{label}
    <input name={name} type="text" inputMode="numeric" autoComplete="off" maxLength={3}
      placeholder={placeholder} value={value||''} onChange={e=>edit(e.target.value)}/>
  </label>;
}

function Receipt({s,d,edit,tool}){
  const {log,pulled,orders}=ledger(s,d);
  const tracking=tool==='ferry'&&d.tracked;
  return <>
    <p>加法工坊送出四份回答。判分程序每判一份，就发一条带单号和分数的回信。一条重送了，另一条没到。每单只记第一次收到的分数。</p>
    <fieldset>
      <legend>① 点一条要移走的重送回信</legend>
      <div className="go-cards">{log.map(({row,id,score})=>
        <button type="button" key={row} data-row={row} data-match={id===tracking} aria-pressed={d.row===row}
          onClick={()=>edit({row:d.row===row?null:row,tracked:id})}>
          <small>第 {row} 条</small><b>{id} 号</b><span>{score} 分</span>
          <small>{d.row===row?'已移走':'保留'}</small>
        </button>
      )}</div>
    </fieldset>
    {tool==='bamboo'&&<p className="go-note">按单号排原始回信<br/>
      {[...log].sort((a,b)=>a.id-b.id).map(r=><span key={r.row}>{r.id} 号 · 第 {r.row} 条　</span>)}
    </p>}
    <fieldset>
      <legend>② 点缺回信的单号，取回原分</legend>
      <div className="go-cards">{orders.map(({id,count})=>
        <button type="button" key={id} data-fetch={id} data-match={tracking===id} aria-pressed={d.fetch===id}
          onClick={()=>edit({fetch:id,tracked:id})}>
          <b>{id} 号</b><small>{count} 条</small>
        </button>
      )}</div>
      <p className="go-note" role="status">{pulled?
        '原账取回 '+pulled.id+' 号，得 '+pulled.score+' 分。上方条数已更新。':
        '每单应有一条回信。换个单号试，前一次取回的分数会撤销。'}</p>
    </fieldset>
    {tool==='ferry'&&<p className="go-aid">{tracking?'追踪 '+tracking+' 号。原始回信中共 '+log.filter(r=>r.id===tracking).length+' 条。':'点回信或单号，跟踪同一单的去向。'}</p>}
    {tool==='lake'&&<p className="go-aid">看原始回信，得 0 分仍算交卷。<br/>
      {orders.map(({id})=><span key={id}>{id} 号 · {log.find(r=>r.id===id)?.score??'空白'}　</span>)}
    </p>}
    <NumberBox name="go-sum" label="③ 补齐后，四份共得几分？" value={d.sum} edit={sum=>edit({sum})} placeholder="0 到 4"/>
  </>;
}

function Slots({label,name,value,edit}){
  return <label>{label}
    <select name={name} value={value} onChange={e=>edit(Number(e.target.value))}>
      {[1,2,3,4,5,6,7,8].map(n=><option key={n} value={n}>{n} 份</option>)}
    </select>
  </label>;
}

function Capacity({s,d,edit,tool}){
  const {backlog,seconds,minimum,card,base,per}=s;
  const {used,safe,waiting,received,rows}=dispatch(s,d);
  const peak=Math.max(backlog,waiting);
  return <>
    <p>加法工坊还有 <b>{backlog} 份</b>没判。限时 <b>{seconds} 秒</b>，至少再接 <b>{minimum} 份</b>新单，结束时新旧都要判完。</p>
    <p>每秒先接单，后判分。并行开几份，每秒最多判几份。显存共 {card} GiB，固定用 {base}，每开一份再用 {per}，至少留 1 GiB 备用。</p>
    <div className="go-slots">
      <Slots name="go-workers" label="同时开几份" value={d.workers} edit={workers=>edit({workers})}/>
      <Slots name="go-in" label="每秒接几份" value={d.input} edit={input=>edit({input})}/>
    </div>
    <div className="go-monitor" aria-live="polite" aria-atomic="true">
      <div className="go-stats">
        <b data-warn={!safe}>占用 {used} / {card} GiB</b>
        <b data-warn={received<minimum}>接单 {received} 份</b>
        <b data-warn={waiting>0}>积压 {waiting} 份</b>
      </div>
      {!safe?<p className="go-alert">未开工。显存连同预留量超出 {used+1-card} GiB。</p>:
        <div aria-label="每秒结束时的积压量">
          {[backlog,...rows.map(r=>r.after)].map((n,i)=>
            <div key={i} className="go-flow">
              <span>{i?i+' 秒后':'开工前'}</span>
              <span><i style={{width:n*100/peak+'%'}}/></span>
              <b>{n} 份</b>
            </div>)}
        </div>}
    </div>
    {tool==='mill'&&<div className="go-aid">上秒积压 ＋ 新单 − 判完 ＝ 本秒积压
      {safe?rows.map(r=><div key={r.sec}>第 {r.sec} 秒　{r.before} ＋ {d.input} − {r.processed} ＝ {r.after}</div>):<div>先让工坊开起来，才有流水账。</div>}
    </div>}
    {tool==='kiln'&&<div className="go-aid">固定 {base} ＋ 并行 {d.workers} × {per} ＋ 预留 1<br/>至少需要 {used+1} GiB，卡上共有 {card} GiB。</div>}
    <small>改动任一项，整段时间会自动重算。每次都从原积压量开始。</small>
  </>;
}

function Release({s,d,edit,tool}){
  const {version,ready,size,first}=s;
  const run=outage(s,d.second);
  return <>
    <p>两台机器要从 v{version-1} 一起切换到 v{version}。甲在第 {ready[0]} 秒就绪，乙在第 {ready[1]} 秒就绪。请在两台都准备好的<b>第一秒</b>放行，整个批次都用新版。</p>
    <fieldset>
      <legend>① 选放行时刻，就绪当秒就可接单</legend>
      <div className="go-seconds">{[1,2,3,4,5,6].map(n=>
        <button type="button" key={n} aria-pressed={d.second===n} data-second={n}
          onClick={()=>edit({second:n,cut:false,batch:null,first:''})}>{n} 秒</button>
      )}</div>
      {tool==='gate'&&<div className="go-aid">两台在所选时刻的准备状态
        {ready.map((sec,i)=><div className="go-lane" key={i}>{i?'乙':'甲'}
          {[1,2,3,4,5,6].map(n=><span key={n} data-now={n===d.second}>{n<sec?'等':'好'}</span>)}
        </div>)}
      </div>}
      <button type="button" className="go-run" disabled={!run||d.cut} data-go="outage" onClick={()=>edit({cut:true})}>
        {d.cut?'已执行切换':'切换并模拟断电'}
      </button>
    </fieldset>
    {d.cut&&run&&<div className="go-saves">
      <p role="status" className={run.compatible?'go-note':'go-alert'}>放行时甲用 v{run.versions[0]}，乙用 v{run.versions[1]}。
        {run.compatible?'三批已算完，写存档时突然断电。':'还可能混入旧版回答，已停止发题。换个放行时间再试。'}</p>
      {run.compatible&&<>
        <p>从第 <b>{first} 题</b>开始，每批按顺序做 <b>{size} 题</b>。每批存档都要有两份文件和一条提交记录。缺一样就不作数。</p>
        <fieldset>
          <legend>② 选最后一份完整提交的存档</legend>
          <div className="go-batches">{run.batches.map(({number,files,marked})=>
            <button type="button" key={number} data-batch={number} aria-pressed={d.batch===number} onClick={()=>edit({batch:number})}>
              <b>第 {number} 批</b><span>{files} / 2 份</span><span>{marked?'有':'无'}提交记录</span>
            </button>
          )}</div>
        </fieldset>
        {tool==='tower'&&<div className="go-aid">所选存档核对单
          {d.batch?<div>第 {d.batch} 批 · 评分文件已写完，题号文件{s.files[d.batch-1]===2?'已写完':'没写完'}。{s.commits.includes(d.batch)?'查到提交时间。':'没有提交时间。'}</div>:<div>先点一份存档，核对两项条件。</div>}
          <div>写完两个文件后，程序才会登记提交时间。</div>
        </div>}
        {tool==='peak'&&<div className="go-aid">断电前的计算范围
          {run.batches.map(r=><div key={r.number}>第 {r.number} 批　{r.start} 至 {r.end} 题</div>)}
        </div>}
        <NumberBox name="go-first" label="③ 恢复后的第一题是几号？" value={d.first} edit={first=>edit({first})} placeholder="题号"/>
      </>}
    </div>}
  </>;
}

const tasks={receipt:Receipt,capacity:Capacity,release:Release};
function Round({id,index,equipped,onResult,again}){
  const [d,set]=useState(id==='capacity'?{workers:2,input:4}:{});
  const [result,show]=useState(null);
  const [active,toggle]=useState('');
  const {tools}=orderById(id);
  const available=Object.hasOwn(tools,equipped)&&tools[equipped];
  const tool=available&&active===equipped?active:'';
  const s=sets[id][index];
  const Task=tasks[id];
  const check=judges[id](s,d);
  const edit=patch=>{set({...d,...patch});show(null);};
  function submit(){
    if(check.incomplete||result)return;
    show(check);
    onResult(check.ok,check.message);
  }
  return <>
    {available&&<button type="button" className="go-tool" data-go="tool" aria-pressed={!!tool}
      onClick={()=>toggle(tool?'':equipped)}>{tool?'收起':'启用'}{byId(equipped).reward} · {available}</button>}
    <fieldset aria-label="模拟操作" disabled={result?.ok} className="go-work">
      <Task {...{s,d,edit,tool}}/>
    </fieldset>
    {!result?.ok&&<div className="go-foot">
      <button type="button" data-go="submit" disabled={!!result||check.incomplete} onClick={submit}>提交验收</button>
      <small>{check.incomplete?check.message:result?'修改后可以再次提交。':'准备好了就提交。'}</small>
    </div>}
    <div role="status">
      {result&&<div className="go-outcome" data-ok={result.ok}>
        <b>{result.ok?'验收通过':'再试一次'}</b>
        <p>{result.message}</p>
        {result.ok&&<button type="button" onClick={again} data-go="again"><Icon name="refresh" size={16}/> 换一批再练</button>}
      </div>}
    </div>
  </>;
}

export default function Orders({id,equipped,onResult,onRestart}){
  const [index,change]=useState(0);
  const top=useRef(null);
  function again(){
    onRestart?.();
    change((index+1)%sets[id].length);
    top.current?.focus();
    top.current?.scrollIntoView({block:'start'});
  }
  return <div className="go-order" data-order={id}>
    <div className="go-top" ref={top} tabIndex={-1}>
      <span>教学模拟 · 第 {index+1} 组 / {sets[id].length} 组</span>
      <Link to={lessons[id][1]}>{lessons[id][0]} <Icon name="arrow" size={15}/></Link>
    </div>
    <Round key={index} {...{id,index,equipped,onResult,again}}/>
  </div>;
}
