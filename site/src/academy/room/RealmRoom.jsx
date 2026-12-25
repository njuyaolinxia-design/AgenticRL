import React,{useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon,numerals} from '../common';
import {byId,regions,trialPath} from '../world/regions';
import {Guardian} from '../world/Atlas';
import Battle from '../world/Battle';
import Exercises from '../volume/Exercises';
import {boatPlan} from '../volume/route';
import {guide} from '../volume/guide';
import {notebook} from './notebook';
import '../volume/Volume.css';
import './RealmRoom.css';

const sequence=[['read','概念讲解'],['lab','动手实验'],['battle','闯关自测'],['code','代码实战']];

// Each challenge changes the surface task. Explain what transfers from
// the experiment, without disclosing any answers to the encounter.
const transitions={
  ferry:'把船交给你。先划到渡口，再分清每一桨的记录。最后换成一个写代码的 AI，找出它从工具那里听到了什么。',
  mill:'编号帮你核对回信。现在看回信来得太快会怎样。每秒收到的份数减去批完的份数，就是这一秒队伍增加的长度。',
  kiln:'把航行簿换成存放文字的缓存。模型处理的一小段文字叫词元，缓存按页分配。看清每页占多少空间，赶在显存用完前排好队。',
  gate:'现在两台机器一起接单。新参数从发出到装好需要时间。先看就绪时刻，再按每一招写明的接收条件核对实际版本。',
  lake:'把一次试航换成同一道题的四份答案。它们要和组内均分比较。留心判分超时的答卷，缺分会影响整组。',
  bamboo:'这次请工具记账。工具在临时工作间运行，账簿却保存在另一台机器上。先查写入记录，再决定怎样恢复。',
  tower:'把存档换成交卷记录。分两层检查，先看整组有没有结束，再确认每一份是否真的交卷。草稿只是答题过程的记录。',
  peak:'本次比较每秒可用的答卷数。先核对版本，再固定设备和题目，改变同时处理的份数。保留每次测量，才能复查。',
};

const examples={
  bamboo:'假如送货员在门口签收了包裹，短信却没发出来，你还会请商家再寄一件吗？先按快递单号查签收记录，才能知道货到了没有。',
  tower:'第 2 批已经提交，第 3 批只写了一半就断电。先回到第 2 批结束时的状态，再处理第 3 批。这样不会把第 2 批学两遍。',
};

function FerryIntro(){
  return <>
    <h2>过江先记这三件事</h2>
    <p>想象船上装了一个会选方向的 AI。它负责做决定，我们叫它<b>智能体</b>。江水、礁石、渡口和划船的规则，合起来叫<b>环境</b>。</p>
    <dl className="rr-stroke">
      <div><dt>观察</dt><dd>看见什么？<strong>船头有礁石</strong></dd></div>
      <div><dt>动作</dt><dd>怎么划？<strong>绕到深水区</strong></dd></div>
      <div><dt>奖励</dt><dd>这一桨几分？<strong>绕行得 0 分</strong></dd></div>
    </dl>
    <p>绕过礁石得 0 分，却让下一桨有机会靠岸拿 +1 分。撞上障碍会得 −1 分。</p>
    <p>根据眼前的情况选择方向的规则叫<b>策略</b>。小船反复试航，根据一路的得分改进策略，这就是<b>强化学习</b>。你先替它掌舵，看看每次选择会留下什么记录。</p>
  </>;
}

function Reading({id}){
  if(id==='ferry')return <FerryIntro/>;
  const unit=guide[id];
  return <>
    <h2>{unit.title}</h2>
    <p>{unit.explain}</p>
    <div className="rr-example"><b>看一个例子</b><p>{examples[id]||unit.example}</p></div>
    <p>{unit.bridge}</p>
  </>;
}

function Practice({id,step,curriculum,continueTo}){
  const {world,saved}=curriculum,region=byId(id);
  const [replay,start]=useState(false);
  const lab=step==='lab';
  const record=saved.voyages[id];
  const passed=lab?record?.last:world.scores[id]===region.moves.length;
  // A result in this visit must stay on screen when its write to storage
  // rerenders the parent. Only offer a shortcut for existing completions.
  const [returning]=useState(!!passed);
  const [retry]=useState(record?.last===false);
  if(returning&&passed&&!replay)return <div className="rr-page rr-return">
    <Guardian region={region}/>
    <h2>{lab?'这次实验已通过':region.spirit+'的招式已全部破解'}</h2>
    <p>{lab?(id==='ferry'?guide.ferry.example:record.proof||'已经收好你的实验结果。'):region.tool}</p>
    {continueTo}
    <button type="button" className="arl-link" onClick={()=>start(true)}>再练一次</button>
  </div>;
  if(lab)return <div className="rr-lab">
    {retry&&record?.last===false&&<small className="rr-revisit">上次未通过，可以继续尝试。</small>}
    <Exercises id={id} plan={boatPlan(saved)} continueTo={continueTo}/>
  </div>;
  return <>
    <p className="rr-brief">{transitions[id]}</p>
    <Battle region={region} progress={world} continueTo={continueTo} replay={replay}/>
  </>;
}

function Code({id,world}){
  const unit=notebook[id],region=byId(id);
  const [index,select]=useState(0);
  const [,value,explain]=unit.cases[index];
  const {code,output}=unit.run(value);
  return <>
    <h2>{unit.title}</h2>
    <p>{unit.tip}</p>
    <div className="rr-input" role="group" aria-label={unit.input}>
      <b>{unit.input}</b>
      {unit.cases.map(([label],i)=>
        <button key={label} type="button" aria-pressed={index===i} onClick={()=>select(i)}>{label}</button>)}
    </div>
    <div className="rr-console">
      <div><span>Python 3</span>切换上方输入，预览输出</div>
      <pre><code>{code}</code></pre>
      <output aria-live="polite">预期输出　<strong>{output}</strong></output>
    </div>
    <p className="rr-reason">{explain}</p>
    {id==='ferry'&&<p>{guide.ferry.bridge}</p>}
    <details className="rr-more">
      <summary>学有余力 · 本境课程与实战</summary>
      <p>上面的代码可复制到 Python 3 运行。网页根据所选输入演示计算结果，不执行 Python。</p>
      {id==='ferry'&&<Link to="/journey/">入门六课 · 从划船到编程助手</Link>}
      {guide[id].links.map(row=><Link key={row.path} to={row.path}>{row.label}</Link>)}
      <Link to={'/map/?realm='+id+'#steps'}>{region.place}的知识清单</Link>
      {world.scores[id]===region.moves.length&&<Link to={trialPath(id)}>{region.place} · 突破考核</Link>}
    </details>
  </>;
}

export default function RealmRoom({id,step,go,curriculum,back}){
  const region=byId(id),index=regions.indexOf(region);
  const page=sequence.findIndex(([key])=>key===step);
  const next=regions[index+1];
  const targets=['动手做实验','挑战'+region.spirit,'试试代码',next?'下一境 · '+next.place:'独立验收 · 接手训练工单'];
  const content=<>{targets[page]}<Icon name="arrow" size={17}/></>;
  const button='arl-btn rr-next';
  const continueTo=page===3&&!next?
    <Link className={button} to="/volume/?realm=audit#lesson">{content}</Link>:
    <button type="button" className={button} onClick={()=>page===3?go(next.id,'read'):go(id,sequence[page+1][0])}>{content}</button>;
  const {saved,world}=curriculum;
  const completed={lab:saved.voyages[id]?.last,battle:world.scores[id]===region.moves.length};
  return <section key={id} className="rr-room" id="room" tabIndex={-1} aria-labelledby="rr-title" data-realm={id} data-step={step}>
    <header className="rr-header">
      <button type="button" className="arl-link" onClick={back}><Icon name="back" size={17}/>返回 3D 总图</button>
      <h1 id="rr-title"><span>第{numerals[index+1]}境 · {region.place}</span>{region.skill}</h1>
      <small>第 {page+1} / 4 步</small>
    </header>
    <nav className="rr-steps" aria-label="本境学习顺序">
      {sequence.map(([key,label],i)=><button key={key} data-step={key} type="button"
        aria-current={step===key?'step':undefined} onClick={()=>{if(step!==key)go(id,key);}}>
        <span>{completed[key]?<><Icon name="check" size={16}/><span className="sr-only">已通过</span></>:i+1}</span>
        {label}
      </button>)}
    </nav>
    {step==='lab'||step==='battle'?
      <Practice key={step} {...{id,step,curriculum,continueTo}}/>:
      <article key={step} className="rr-page">
        {step==='read'?<Reading id={id}/>:<Code id={id} world={world}/>}
        {continueTo}
      </article>}
  </section>;
}
