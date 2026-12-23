import React,{useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import MissionShell from '../../academy/MissionShell';
import {Icon,pad} from '../../academy/common';
import {Options,slider} from '../../academy/StudyTools';
import {recordEvidence} from '../../academy/learning.js';
import {useLearning} from '../../academy/useLearning';
import {bestPlan,capacity,checkAnswers,nextTicket,report,simulate,tickets} from '../../academy/missionPlatform.js';
import '../../academy/MissionPlatform.css';

const steps=[['diagnose','找瓶颈'],['repair','搭平台'],['verify','独立验收'],['code','改代码']];
const practice=tickets[0];
const goal=bestPlan(practice);
const reference=`def my_plan(t):
    best = None
    for writers in range(1, t.cards):
        start = min(writers * t.write, t.judge)
        train = (t.cards - writers) * t.train
        rate = min(start, train)
        if best is None or rate > best[1]:
            best = writers, rate
    writers, rate = best
    for emergency in range(rate, -1, -1):
        rows = simulate(t, writers, rate, emergency)
        if max(r.waiting for r in rows) <= t.limit:
            if rows[-1].waiting == 0:
                return writers, rate, emergency
    return None`;

function Pipeline({ticket,cap}){
  return <div className="mp-flow" aria-label="平时每轮的处理上限">
    {[
      ['生成',cap.writers+' 张卡',cap.generate],
      ['判分','独立服务',ticket.judge],
      ['训练',cap.trainers+' 张卡',cap.train],
    ].map(([title,who,count])=><div key={title}>
      <b>{title}</b><small>{who}</small><strong>{count} 组</strong>
    </div>)}
  </div>;
}

function Diagnose(){
  const [choice,pick]=useState(null);
  return <section id="diagnose">
    <div className="arl-kicker">01 · 看懂整条线</div>
    <h2>七张显卡，怎么分工？</h2>
    <p>你要搭一套教 AI 做题的平台。每出一道题，AI 写四份答案，合起来算<b>一组</b>。判完四份才把整组交给训练程序，让它学着改进。只看训练真正用掉了几组。</p>
    <div className="mq-card mp-lab">
      <h3>问道峰 · 开工第一轮</h3>
      <p>四张卡写答案，每张最多写 4 组。另三张卡训练，每张最多用 3 组。判分有自己的机器，每轮最多判 11 组。下图都是上限。</p>
      <Pipeline ticket={practice} cap={capacity(practice,4)}/>
      <p>这一轮只发 11 组，写完就判，判好再训练。开头没人排队。<b>哪一步会让答卷积压？</b></p>
      <Options label="选出处理不完的环节" values={[[0,'生成'],[1,'判分'],[2,'训练']]} value={choice} set={pick}/>
      <div role="status">{choice!==null&&<div className="mq-note" data-ok={choice===2}>
        {['最多能写 16 组，只发了 11 组，这一步有余力。往后看。','判分服务能判完 11 组。下一步能把它们全用掉吗？','对。训练只用掉 9 组，剩下 2 组要排队。再给生成端加卡，训练端还得少一张。'][choice]}
        {choice===2&&<div><a className="arl-link" href="#repair">换换分工 <Icon name="arrow" size={16}/></a></div>}
      </div>}</div>
    </div>
    <p>最慢的环节限制整条线的速度，叫<b>瓶颈</b>。每轮实际完成训练的组数，就是这里的<b>吞吐量</b>。机器有余力时，可以用这部分余力消化之前的积压。</p>
  </section>;
}

function Timeline({plan}){
  return <table className="mq-table" aria-label="逐轮发题和训练记录，单位为组">
    <thead><tr><th>轮次</th><th>发题</th><th>能学</th><th>学完</th><th>剩余</th></tr></thead>
    <tbody>{plan.rows.map(row=>
      <tr key={row.round} className={row.down?'mp-down':undefined}>
        <th scope="row">{row.round}{row.down&&<small> 掉线</small>}</th>
        <td>{row.sent}</td><td>{row.slots}</td><td>{row.trained}</td><td>{row.waiting}</td>
      </tr>)}</tbody>
  </table>;
}

function feedback(plan,fault){
  const {cap,rate,emergency,waiting,peak}=plan;
  if(rate>cap.train)return '平时每轮就会多积 '+(rate-cap.train)+' 组。试着挪一张生成卡去训练。';
  if(cap.rate<goal.rate)return '现在最多稳定处理 '+cap.rate+' 组。看看三处上限，试着把卡挪给最慢的一边。';
  if(rate<goal.rate)return '三处上限都比发题量高。平时可以多发一些。';
  if(!fault)return '平时分工合适。试试让一张训练卡掉线，看看这套分工能不能应付意外。';
  if(peak>practice.limit)return '最多积压 '+peak+' 组，超过上限。故障时少发几组。';
  if(waiting)return '第 3 轮剩下 '+plan.rows[2].waiting+' 组。第 4 轮最多用 12 组，新发 11 组后只能补 1 组。故障那轮再少发点。';
  if(emergency<goal.emergency)return '能清空。第 4 轮还有余力，第 3 轮能否再多发一组？';
  return '通过。第 3 轮发 10 组，用掉 9 组。剩下的 1 组留到第 4 轮，和新来的 11 组一起用完。';
}

function Repair(){
  const [writers,split]=useState(4);
  const [normal,send]=useState(11);
  const [down,reduce]=useState(11);
  const [fault,toggle]=useState(false);
  const cap=capacity(practice,writers);
  const rate=Math.min(normal,cap.start);
  const emergency=Math.min(down,rate);
  const plan=simulate(practice,writers,rate,emergency,fault);
  const right=fault&&plan.safe&&plan.used===goal.used;
  return <section id="repair">
    <div className="arl-kicker">02 · 搭平台</div>
    <h2>平时跑得快，少一张卡还能按时收工吗？</h2>
    <ol>
      <li>先让三处都能接住每轮 <b>11 组</b>。发题量最多调到生成和判分都能处理的数，已经发出的组不能丢。</li>
      <li>再点「模拟掉线」。第 3 轮开始前，一张训练卡掉线。只在这轮少发一些，第 4 轮卡就回来，照常发题。</li>
      <li>每轮结束最多允许 <b>2 组</b>排队。第 4 轮结束必须清空。试着让故障轮也尽量多发。</li>
    </ol>
    <div className="mq-card mp-lab">
      <div className="mq-spread">
        <h3>调度台 · 共 7 张卡</h3>
        <button type="button" className="arl-link" onClick={()=>{split(4);send(11);reduce(11);toggle(false);}}><Icon name="refresh" size={16}/>重置</button>
      </div>
      <Pipeline ticket={practice} cap={cap}/>
      {slider('生成用几张？其余给训练',writers,split,1,6,' 张')}
      {slider('平时每轮发几组？',rate,send,1,cap.start,' 组')}
      <div className="mq-spread">
        <button type="button" className="arl-btn" id="mp-fail" aria-pressed={fault} onClick={()=>toggle(!fault)}>{fault?'取消掉线':'模拟掉线'}</button>
        <span>第 3 轮能学 {fault?cap.reduced:cap.train} 组</span>
      </div>
      {fault&&slider('掉线这轮发几组？',emergency,reduce,0,rate,' 组')}
      <div role="status">
        <div className="mp-stats"><span>共学完 <b>{plan.used} 组</b></span><span>最多等 <b>{plan.peak} 组</b></span><span>最后剩 <b>{plan.waiting} 组</b></span></div>
        <div className="mq-note" data-ok={right||(!fault&&plan.safe)}>{feedback(plan,fault)}
          {right&&<div><a className="arl-link" href="#verify">领取独立工单 <Icon name="arrow" size={16}/></a></div>}
        </div>
      </div>
      <Timeline plan={plan}/>
      <details><summary>有时学完的比新发的多，为什么？</summary>
        <p>先取队里最早的，再取刚判完的。把上一轮剩余加到这一轮发题数上，就是可用组数。能学和可用两者取小，才是实际学完的。最后一列记录还没学的组。</p>
      </details>
    </div>
    <p>题目约定每张卡可以独立工作。真实训练还要先看<Link to="/missions/oom/">每张卡装不装得下</Link>。如果几张卡必须一起工作，掉一张可能整组停工。这时要暂停发题，<Link to="/missions/recovery/">查最后一次可靠存档</Link>，再核对<Link to="/missions/weights/">恢复后实际使用的版本</Link>。</p>
  </section>;
}

function Delivery({ticket}){
  const {temporary}=useLearning();
  const plan=bestPlan(ticket);
  const {cap,emergency,rate,used,peak}=plan;
  const paused=simulate(ticket,plan.writers,rate,0);
  return <div className="mq-award">
    <h3><Icon name="seal"/> 独立验收通过</h3>
    <Pipeline ticket={ticket} cap={cap}/>
    <p>这套分工平时每轮能用 {rate} 组。掉线那轮能用 {cap.reduced} 组，发 {emergency} 组。最多等了 {peak} 组，最后全部用完。</p>
    <Timeline plan={plan}/>
    <p>共学完 {rate} × {ticket.rounds-1} ＋ {emergency} ＝ <b>{used} 组</b>，也就是 {used*4} 份答案。比掉线时整轮暂停发题多学了 {used-paused.used} 组。</p>
    <p>{temporary?'进度只在本次会话里保留，请下载方案。':'已记入本机修炼手记。方案附有平台分工、故障处置、逐轮记录和复算命令。'}</p>
    <div className="mq-actions">
      <a className="arl-btn" download={'platform-report-'+ticket.id+'.md'} href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(report(ticket))}>下载架构方案</a>
      <Link className="arl-link" to="/progress/#evidence">查看修炼手记 <Icon name="arrow" size={16}/></Link>
    </div>
  </div>;
}

function Hints({ticket}){
  return <details>
    <summary>展开分工表，比较各项上限</summary>
    <p>逐行找出三个上限中最小的数，填在纸上。这就是这套分工平时能持续达到的速度。圈出其中最大的数。相同时，选生成卡少的那一行。</p>
    <table className="mq-table" aria-label="不同分工下的每轮处理上限，单位为组">
      <thead><tr><th>生成卡</th><th>生成</th><th>判分</th><th>训练</th></tr></thead>
      <tbody>{Array.from({length:ticket.cards-1},(_,i)=>{
        const cap=capacity(ticket,i+1);
        return <tr key={i}><th scope="row">{i+1} 张</th><td>{cap.generate}</td><td>{ticket.judge}</td><td>{cap.train}</td></tr>;
      })}</tbody>
    </table>
    <details><summary>掉线那轮能留几组？</summary>
      <p>从平时训练上限减掉 {ticket.train}，就是掉线那轮的训练上限。恢复后还有 {ticket.rounds-ticket.outage} 轮，每轮的补课余力是「训练上限减平时发题数」。</p>
      <p>留给后面的组数既不能超过 {ticket.limit} 组，也不能超过剩下几轮的补课余力之和。如果训练卡本来就有富余，这一轮也可以照常发。</p>
    </details>
  </details>;
}

function Verify(){
  const {evidence}=useLearning();
  const [ticket,assign]=useState(null);
  const [answers,edit]=useState([]);
  const [mistake,warn]=useState(null);
  const [passed,finish]=useState(false);
  const heading=useRef();
  function receive(){
    assign(nextTicket(ticket));edit([]);warn(null);finish(false);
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
    finish(true);
    recordEvidence('platform');
    requestAnimationFrame(()=>{
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:'start'});
    });
  }
  return <section id="verify" data-ticket={ticket?.id}>
    <div className="arl-kicker">03 · 独立验收{evidence.platform&&' · 已通过'}</div>
    <h2 ref={heading} tabIndex={-1}>换一套设备，交出你的设计</h2>
    <p>这一次你决定卡怎么分、平时发多少组、故障时怎样调整。判分服务单独提供，生成和训练各至少一张卡。每组四份答案，按整组计算。</p>
    <div className="mq-card">
      <div className="mq-spread">
        <h3>{ticket?'工单 '+pad(ticket.id)+' · '+ticket.cards+' 张卡':'问道峰 · 新平台'}</h3>
        <button className={ticket?'arl-link':'arl-btn'} type="button" onClick={receive}>{ticket?'换一组数据':'领取工单'}</button>
      </div>
      {!ticket?<p>可以用纸笔，也可以展开分工表。四项都对后，下载属于你的架构方案。</p>:
        passed?<Delivery ticket={ticket}/>:
        <form onSubmit={submit}>
          <p><b>每轮上限</b>　每张生成卡写 {ticket.write} 组，判分服务总共判 {ticket.judge} 组，每张训练卡学 {ticket.train} 组。全程分工固定。</p>
          <ol>
            <li>先找出平时能一直不积压的最高发题量。几种分法一样快，选<b>生成卡最少</b>的，把余力留给训练。</li>
            <li>总共 {ticket.rounds} 轮。第 <b>{ticket.outage} 轮</b>开始前一张训练卡掉线，只掉这一轮。故障轮尽量多发，但不能超过平时。其余每轮都按平时最高量发。</li>
            <li>开始没有积压。先学之前剩下的，不能丢组。每轮结束最多允许 <b>{ticket.limit} 组</b>排队，最后一轮结束必须清空。</li>
          </ol>
          <Hints ticket={ticket}/>
          {['给生成端几张卡？其余全部用于训练','平时每轮发几组？','掉线那一轮最多发几组？','总共完成了几组训练？'].map((label,i)=>
            <label className="mq-field" key={i}>
              <span>{label}</span>
              <input name={'entry'+i} value={answers[i]??''} inputMode="numeric" autoComplete="off" placeholder="填整数" maxLength={4}
                aria-invalid={mistake?.[0]===i} aria-describedby={mistake?.[0]===i?'mp-hint':undefined}
                onChange={e=>{const next=[...answers];next[i]=e.target.value;edit(next);warn(null);}}/>
              {mistake?.[0]===i&&<small id="mp-hint" role="alert">{mistake[1]}</small>}
            </label>)}
          <button className="arl-btn" type="submit">提交验收</button>
        </form>}
    </div>
  </section>;
}

function Code(){
  const url=useBaseUrl('/labs/platform_mission.py');
  return <section id="code">
    <div className="arl-kicker">04 · 可选工程挑战</div>
    <h2>写一个会挑方案的程序</h2>
    <p><a href={url} download="platform_mission.py">下载 platform_mission.py</a>，用 Python 3.10 或更新版本运行，无需显卡。在下载目录打开<Link to="/foundations/#python">终端</Link>，逐行试试。Windows 可把 <code>python3</code> 换成 <code>py</code>。</p>
    <pre><code>{'python3 platform_mission.py\npython3 platform_mission.py --writers 3 --rate 11 --emergency 11\npython3 platform_mission.py --writers 3 --rate 11 --emergency 10'}</code></pre>
    <p>第一条沿用四张生成卡，训练持续积压。第二条调整分工，掉线时照常发，最后剩一组。第三条在掉线时少发一组，四轮正好用完 43 组。</p>
    <p>现在改写 <code>my_plan</code>。输入工单，返回生成卡数、平时发题量和掉线那轮的发题量。运行 <code>python3 platform_mission.py --check</code>，目标是通过 11 组检查。</p>
    <details><summary>写完再看参考实现</summary>
      <p>先从一张生成卡开始试。只有更快才替换旧方案，这样同速会留下生成卡更少的分法。再从平时的发题量往下试，直到每轮排队都没超限，最后也没积压。</p>
      <pre><code>{reference}</code></pre>
    </details>
    <p className="arl-note">这是固定速度下的容量推演。假设每轮内依次完成生成、判分、训练，各卡可独立工作，版本与数据都可用。真实部署要测量不同长度的答案、通信和换版时间。网页只记录独立验收，脚本结果由你在本机核对。</p>
    <div className="mq-spread">
      <Link className="arl-link" to="/docs/advanced/capstone/">对照真实的 verl 综合实验</Link>
      <Link className="arl-link" to="/world/?realm=peak">回问道峰检验吞吐量 <Icon name="arrow" size={16}/></Link>
    </div>
  </section>;
}

export default function PlatformMission(){
  return <MissionShell id="platform" steps={steps}
    description="分配生成与训练资源，观察吞吐和积压，试一次掉线，验收后下载可复算的平台设计。"
    intro="从一道题的四份答案出发，把生成、判分和训练接起来。你来分配显卡，再让一张卡掉线，检验这套方案。">
    <Diagnose/><Repair/><Verify/><Code/>
  </MissionShell>;
}
