import React,{useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import MissionShell from '../../academy/MissionShell';
import {Icon,pad} from '../../academy/common';
import {recordEvidence} from '../../academy/learning.js';
import {useLearning} from '../../academy/useLearning';
import {modelGB} from '../../academy/budget.js';
import {bestPlan,checkAnswers,nextTicket,portions,problem,report,simulate,stageNames,stages,tickets} from '../../academy/missionOom.js';
import '../../academy/MissionOom.css';

const practice=tickets[0];
const steps=[['diagnose','读账单'],['repair','分批训练'],['verify','独立验收'],['code','改代码']];
const reference=`def my_plan(ticket):
    for stage in range(4):
        for micro in (8, 4, 2, 1):
            batch = ticket.cards * micro
            if ticket.target % batch != 0:
                continue
            cost = memory_gb(ticket, stage, micro)
            if cost <= ticket.capacity:
                return stage, micro, ticket.target // batch
    return None`;

function Diagnose(){
  const [choice,choose]=useState(null);
  return <section id="diagnose">
    <div className="arl-kicker">01 · 看现场</div>
    <h2>八张卡一共 192 GB，怎么还放不下？</h2>
    <p>把八张显卡想成八张课桌。每张桌子只有 24 GB 的桌面，这块空间叫<b>显存</b>。老师发了 32 份不同的练习，每桌分到 4 份。桌上还得摊开一整套教材和笔记。</p>
    <div className="mq-card">
      <h3>赤炉山 · 第 1 张卡的开销</h3>
      <p>这次训练用了一个有 70 亿个参数的模型，简称 7B。开工前，程序预估每张卡都要放这些数据。</p>
      <dl className="mo-costs">{[
        ['模型现在学到的数值（权重）',14],
        ['调整这些数值的方向（梯度）',14],
        ['优化器的记录和高精度副本',84],
        ['4 份练习的中间结果，每份 3 GB',12],
        ['给临时开销预留的空间',2],
      ].map(([label,n])=><div key={label}><dt>{label}</dt><dd>{n} GB</dd></div>)}</dl>
      <div className="mq-note" data-ok="false"><b>显存不足（OOM）</b>　每卡预计需要 126 GB，容量只有 24 GB。</div>
      <details><summary>这三笔模型开销怎么算出来的？</summary>
        <p>这里 1 GB 是十亿字节。每个参数的权重和梯度各占 2 字节，所以各要 7 × 2 ＝ 14 GB。用来决定怎样调整模型的程序叫优化器。这里它要存两份统计记录，还要留一份高精度权重，每份每个参数占 4 字节，合计 7 × 3 × 4 ＝ 84 GB。</p>
        <p>前三笔合称<b>模型状态</b>，总共 112 GB。想从头算一次，可以先看<Link to="/docs/advanced/memory/">显存账本</Link>。</p>
      </details>
      <fieldset className="mo-guess">
        <legend>如果每张卡每次只做 1 份，其他设置都不动，能开工吗？</legend>
        {['能，八张卡加起来有 192 GB','不能，每张卡还是要放一整套模型状态'].map((text,i)=>
          <button key={text} type="button" aria-pressed={choice===i} onClick={()=>choose(i)}>{text}</button>)}
      </fieldset>
      <div role="status">{choice!==null&&<div className="mq-note" data-ok={choice===1}>
        {choice===0?'每桌都放了一份相同的教材。再看前三行，光这三笔能放进一张卡吗？':
          <>对。单卡还需要 112 ＋ 3 ＋ 2 ＝ 117 GB。下一步让八张卡分着存这 112 GB。<br/><a href="#repair" className="arl-link">动手分一分 <Icon name="arrow" size={17}/></a></>}
      </div>}</div>
    </div>
  </section>;
}

function Ledger({ticket,plan}){
  const {cards,capacity,reserve,perSample,target}=ticket;
  const {states,activation,micro,accumulation,total,left,batch}=plan;
  const items=[['模型状态',states.total],['中间结果',activation],['预留',reserve]];
  return <div className="mo-visual">
    <div className="mq-spread"><b>每卡 {total} / {capacity} GB</b>
      <strong data-full={left<0}>{left<0?'超出 '+(-left):left===0?'正好装满':'还剩 '+left} GB</strong></div>
    <div className="mo-bar" aria-hidden="true">{items.map(([name,size])=>
      <span key={name} style={{width:100*size/Math.max(capacity,total)+'%'}}/>)}
      {left<0&&<i style={{left:100*capacity/total+'%'}}/>}
    </div>
    <div className="mo-legend">{items.map(([name,size])=><span key={name}>{name} {size}</span>)}</div>
    {left<0&&<small>整条代表所需空间。斜纹部分超出容量。</small>}
    <div className="mo-result" role="status" aria-atomic="true">
      <div>每卡　{states.total} ＋ {micro} × {perSample} ＋ {reserve} ＝ <b>{total} GB</b></div>
      <div>{cards} 卡 × {micro} 份 × {accumulation} 轮 ＝ <strong data-full={batch!==target}>{batch} 份</strong> <span>（目标 {target} 份）</span></div>
    </div>
  </div>;
}

function Buttons({label,choices,value,change,unit}){
  return <fieldset className="mo-options">
    <legend>{label}</legend>
    {choices.map(n=><button type="button" key={n} aria-pressed={value===n} onClick={()=>change(n)}>
      {n}{unit}{!unit&&<small>{stageNames[n]}</small>}
    </button>)}
  </fieldset>;
}

function Repair(){
  const [stage,setStage]=useState(0);
  const [micro,setMicro]=useState(4);
  const [rounds,setRounds]=useState(1);
  const [checked,check]=useState(false);
  const change=setter=>v=>{setter(v);check(false);};
  const plan=simulate(practice,stage,micro,rounds);
  const {weights,gradients,optimizer}=plan.states;
  const fault=problem(practice,plan);
  return <section id="repair">
    <div className="arl-kicker">02 · 动手修复</div>
    <h2>每张卡装得下，32 份也要学全</h2>
    <p>八张卡合用一套模型，每张卡只负责存一部分，这叫<b>分片</b>。先试 3 级，把前三笔都分掉。接着试试每卡每轮少做几份。做完一轮，可以把调整方向攒下来，清空中间结果，腾出位置做下一轮。最后才更新一次模型。</p>
    <p>先找出能装下的最低分片等级。等级相同时，每卡每轮尽量多做几份。</p>
    <div className="mq-card">
      <div className="mq-spread"><h3>试运行 · 每卡 24 GB</h3>
        <button className="arl-link" onClick={()=>{setStage(0);setMicro(4);setRounds(1);check(false);}}><Icon name="refresh" size={16}/>重置</button>
      </div>
      <Buttons label="① 分片等级，往右多分一项" choices={stages} value={stage} change={change(setStage)}/>
      <div className="mo-split">权重 {weights} ＋ 梯度 {gradients} ＋ 优化器和副本 {optimizer} ＝ {plan.states.total} GB</div>
      <Buttons label="② 每卡每轮做几份？" choices={portions} unit=" 份" value={micro} change={change(setMicro)}/>
      <Buttons label="③ 攒几轮才更新一次？" choices={portions} unit=" 轮" value={rounds} change={change(setRounds)}/>
      <Ledger ticket={practice} plan={plan}/>
      <div className="mq-actions">
        <button type="button" className="arl-btn" onClick={()=>check(true)}>检查方案</button>
        <details><summary>还有哪里能改？</summary>
          <p>只分优化器和梯度时，权重依然独占 14 GB。试完 3 级，扣掉 2 GB 预留后，还能放几个 3 GB？如果每轮八张卡一共只做了 16 份，要做几轮才有 32 份？</p>
        </details>
      </div>
      <div role="status">{checked&&<div className="mq-note" data-ok={!fault}>
        {fault?fault[1]:<>通过。每张卡只要同时放 2 份中间结果，下一轮可以复用这 6 GB。八张卡一轮做 16 份，攒两轮再更新，正好 32 份。<br/>
          <a href="#verify" className="arl-link">换个模型再试 <Icon name="arrow" size={16}/></a></>}
      </div>}</div>
    </div>
    <p>为什么先试低等级？分得越细，计算时可能要在卡之间传更多数据。这道练习给出了取舍规则。真实训练时，哪种搭配更快还要实测。</p>
    <details><summary>怎么对应到训练代码里的设置？</summary>
      <p>这里的 1、2、3 级对应<Link to="/docs/advanced/parallel/">ZeRO 的三种分片范围</Link>。每卡每轮的份数叫微批量（micro batch size），每份的中间结果叫激活值。把几轮算出的梯度合起来再更新叫梯度累积（gradient accumulation）。实际还要按样本或有效词元数正确归一化。</p>
    </details>
  </section>;
}

function Verify(){
  const {temporary,evidence}=useLearning();
  const [ticket,assign]=useState(null);
  const [answers,edit]=useState([]);
  const [mistake,warn]=useState(null);
  const [plan,accept]=useState(null);
  const heading=useRef(null);
  function receive(){
    assign(nextTicket(ticket));edit([]);warn(null);accept(null);
    heading.current.focus({preventScroll:true});
  }
  function submit(e){
    e.preventDefault();
    const fault=checkAnswers(ticket,answers);
    warn(fault);
    if(fault){
      e.currentTarget.elements.namedItem('entry'+fault[0]).focus();
      return;
    }
    accept(bestPlan(ticket));
    recordEvidence('oom');
    requestAnimationFrame(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'start'});});
  }
  return <section id="verify" data-ticket={ticket?.id}>
    <div className="arl-kicker">03 · 独立验收{evidence.oom&&' · 已通过'}</div>
    <h2 tabIndex={-1} ref={heading}>换一批卡，还要把所有东西都分掉吗？</h2>
    <p>试着独立配一次。表里已经算好每级的模型状态。剩下的空间要留给这一轮的中间结果和临时开销。</p>
    <div className="mq-card">
      <div className="mq-spread">
        <h3>{ticket?'工单 '+pad(ticket.id)+' · '+ticket.billions+'B 模型':'赤炉山 · 新工单'}</h3>
        <button type="button" className={ticket?'arl-link':'arl-btn'} onClick={receive}>{ticket?'换一组数据':'领取工单'}</button>
      </div>
      {!ticket?<p>选等级、分份数、算轮数，最后交一张单卡账单。四项都对就能下载报告。</p>:
        plan?<div className="mq-award">
          <h3><Icon name="seal"/> 独立验收通过</h3>
          <p>你选了 {plan.stage} 级。{plan.stage>0&&<>低一级时，哪怕每张卡每轮只做 1 份，也要 {modelGB(ticket.billions,ticket.cards,plan.stage-1).total+ticket.perSample+ticket.reserve} GB，超过每卡 {ticket.capacity} GB 的预算。</>}</p>
          <Ledger ticket={ticket} plan={plan}/>
          <p>{temporary?'进度仅在本次会话保留，请下载报告。':'已记入本机修炼手记。报告包含计算过程和复算命令。'}</p>
          <div className="mq-actions">
            <a download={'oom-report-'+ticket.id+'.md'} className="arl-btn" href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(report(ticket,plan))}>下载排障报告</a>
            <Link className="arl-link" to="/progress/#evidence">查看修炼手记 <Icon name="arrow" size={16}/></Link>
          </div>
        </div>:
        <form onSubmit={submit}>
          <p><b>{ticket.cards} 张卡，每张 {ticket.capacity} GB</b>。每张卡要预留 {ticket.reserve} GB。每同时做 1 份练习需要 {ticket.perSample} GB 中间结果。所有卡合计正好用 <b>{ticket.target} 份</b>更新一次模型。</p>
          <table className="mq-table">
            <thead><tr><th scope="col">分片等级</th><th scope="col">每卡模型状态</th></tr></thead>
            <tbody>{stages.map(n=><tr key={n}><th scope="row">{n} 级 · {stageNames[n]}</th><td>{modelGB(ticket.billions,ticket.cards,n).total} GB</td></tr>)}</tbody>
          </table>
          <p>先找能装下的最低等级。固定这个等级后，每卡每轮从 1、2、4、8 份中选最多的。等于容量也算合格。</p>
          {['最低用几级？','每卡每轮最多做几份？','攒几轮再更新？','每卡合计多少 GB？包括预留'].map((text,i)=>
            <label className="mq-field" key={i}><span>{text}</span>
              <input name={'entry'+i} inputMode={i===3?'decimal':'numeric'} value={answers[i]??''} maxLength={i===3?9:4}
                autoComplete="off" placeholder={i===3?'可填小数':'填整数'} aria-invalid={mistake?.[0]===i}
                aria-describedby={mistake?.[0]===i?'mo-hint':undefined}
                onChange={e=>{const next=[...answers];next[i]=e.target.value;edit(next);warn(null);}}/>
              {mistake?.[0]===i&&<small id="mo-hint" role="alert">{mistake[1]}</small>}
            </label>)}
          <button type="submit" className="arl-btn">提交验收</button>
          <details><summary>第一笔该怎么算？</summary>
            <p>从 0 级往下看。用 {ticket.capacity} 减去表里的数字，再减去预留的 {ticket.reserve}。第一次还剩至少 {ticket.perSample} GB 时，至少能做 1 份。试试 2 份、4 份、8 份。轮数要用目标 {ticket.target} 除以所有卡一轮的总份数。</p>
          </details>
        </form>}
    </div>
  </section>;
}

function Code(){
  const script=useBaseUrl('/labs/oom_mission.py');
  return <section id="code">
    <div className="arl-kicker">04 · 可选工程挑战</div>
    <h2>让电脑自动给出能装下的配置</h2>
    <p>在电脑上<a href={script} download="oom_mission.py">下载 oom_mission.py</a>。只需 Python 3.10 或更新版本，无需显卡。第一次运行可先看<Link to="/foundations/#python">终端说明</Link>。Windows 可以把下文的 <code>python3</code> 换成 <code>py</code>。</p>
    <ol>
      <li>运行 <code>python3 oom_mission.py</code>，找出单卡合计 126 GB 的那一行。</li>
      <li>运行下方命令。改成 3 级分片、每卡 2 份、累积 2 轮后，每卡合计应该是 22 GB，有效批量是 32 份。要复算独立工单，用报告里的命令。</li>
    </ol>
    <pre><code>python3 oom_mission.py --stage 3 --micro 2 --accumulation 2</code></pre>
    <p>打开脚本，找到 <code>my_plan</code>。现在它只返回旧配置。让它替你从最低等级开始逐个试，保存后运行 <code>python3 oom_mission.py --check</code>。目标是通过 10 组检查，包括刚好装满和根本无解的情况。</p>
    <details><summary>写完再看参考实现</summary>
      <p>每个等级从 8 份往下试。百分号求余数，如果目标不能被一轮的总份数整除，就跳过。检查容量后再做整数除法，得到轮数。全都不合适就返回 <code>None</code>。</p>
      <pre><code>{reference}</code></pre>
    </details>
    <p className="arl-note">这里用十进制 GB，假设样本等长、各轮复用激活值空间。真实训练还要测量分片临时聚合、通信缓冲、长样本等带来的峰值。浏览器只记录独立验收结果，电脑上的代码由你自己运行。</p>
    <div className="mq-spread"><Link className="arl-link" to="/docs/advanced/parallel/">继续算分片的通信量</Link>
      <Link className="arl-link" to="/world/?realm=kiln">去赤炉山试试推理显存 <Icon name="arrow" size={16}/></Link></div>
  </section>;
}

export default function Oom(){
  return <MissionShell id="oom" steps={steps}
    description="从单卡显存账单出发，亲手调整分片、每卡的样本数和梯度累积轮数，修复一次训练显存不足。"
    intro="八张显卡一起训练，刚开工就报显存不足。试试怎样分摊开销，让每次更新仍能用上全部 32 份练习。">
    <Diagnose/><Repair/><Verify/><Code/>
  </MissionShell>;
}
