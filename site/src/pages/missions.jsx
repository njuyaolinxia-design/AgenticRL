import React, {useRef,useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {Icon,Intro,pad} from '../academy/common';
import {slider} from '../academy/StudyTools';
import {recordEvidence} from '../academy/learning.js';
import {useLearning} from '../academy/useLearning';
import {checkAnswers,nextTicket,problem,readNumber,replay,report,tickets,workerLimit} from '../academy/missionQueue.js';
import '../academy/Missions.css';

const practice=tickets[0];
const steps=[['diagnose','读日志'],['repair','调速度'],['verify','独立验收'],['code','改代码']];
const reference=`def my_plan(ticket):
    for workers in range(LIMIT + 1):
        high = ticket.ceiling
        low = ticket.floor
        for rate in range(high, low - 1, -1):
            rows = replay(ticket, workers, rate)
            if rows[-1].waiting == 0:
                return workers, rate
    return None`;

function TickTable({rows}){
  return <table className="mq-table">
    <thead><tr><th>第几秒</th><th>新生成</th><th>训练用掉</th><th>仍等候</th></tr></thead>
    <tbody>{rows.map(({second,rate,trained,waiting})=>
      <tr key={second}><th scope="row">{second}</th><td>{rate}</td><td>{trained}</td><td>{waiting}</td></tr>
    )}</tbody>
  </table>;
}

function Diagnose(){
  const [value,edit]=useState('');
  const [checked,check]=useState(false);
  const answer=readNumber(value);
  const right=answer===practice.start;
  const rows=replay({...practice,start:0}).rows.slice(0,3);
  return <section id="diagnose">
    <div className="arl-kicker">01 · 看现场</div>
    <h2>答案越积越多，哪一步慢了？</h2>
    <p>AI 每秒写出 12 份答案，训练程序每秒最多用 8 份来更新模型。用不完的按先后顺序排队。等得越久，训练用到的答案就可能越旧。</p>
    <div className="mq-card">
      <h3>百工坊 · 前 3 秒的记录</h3>
      <p>开头没有答案在等。每秒先生成，再训练。最右一列是这一秒结束时还在等的份数。</p>
      <TickTable rows={rows}/>
      <details><summary>程序里这几行长什么样？</summary>
        <p>下面是模拟日志。in 是这秒新来的，used 是这秒用掉的，waiting 是还没用掉的。</p>
        <pre>{rows.map(row=>'t='+row.second+' in='+row.rate+' used='+row.trained+' waiting='+row.waiting).join('\n')}</pre>
      </details>
      <form onSubmit={e=>{e.preventDefault();check(true);}}>
        <label htmlFor="mq-guess">照这个速度，到第 10 秒末还有多少份在排队？</label>
        <div className="mq-actions">
          <input id="mq-guess" inputMode="numeric" maxLength={4} value={value} placeholder="填份数"
            onChange={e=>{edit(e.target.value);check(false);}} aria-invalid={checked&&!right} aria-describedby="mq-explain"/>
          <button className="arl-btn" type="submit">核对</button>
        </div>
        <div role="status" id="mq-explain">
          {checked&&<p className="mq-note" data-ok={right}>{right?'答对了。每秒多出 12 − 8 ＝ 4 份。10 秒后有 40 份在排队。':
            answer===4?'4 份是每秒多出来的，10 秒会累积多少？':
            answer===80?'80 份是训练已经用掉的。10 秒一共生成多少份？再从中减掉 80。':
            answer===null?'请填一个非负整数，只写数字。':'先看最后一列。每秒比上一秒多几份？把这个数乘 10。'}</p>}
        </div>
        {checked&&right&&<a className="arl-link" href="#repair">去试修复方案 <Icon name="arrow" size={17}/></a>}
      </form>
    </div>
  </section>;
}

function Chart({ticket,plan}){
  const before=replay(ticket);
  const span=before.waiting;
  const point=(i,row)=>[100*i/ticket.seconds,100*(1-row.waiting/span)].join(',');
  const trace=result=>[{waiting:ticket.start},...result.rows].map((row,i)=>point(i,row)).join(' ');
  return <figure className="mq-chart">
    <figcaption>等候份数 <span>从 {ticket.start} 份开始</span></figcaption>
    <div className="mq-plot" aria-hidden="true">
      <span>{span}</span><span>0</span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polygon points={'0,100 '+trace(plan)+' 100,100'} fill="var(--jade)" opacity=".1"/>
        <polyline points={trace(plan)} vectorEffect="non-scaling-stroke" stroke="var(--jade)" strokeWidth="3" fill="none"/>
        <polyline points={trace(before)} vectorEffect="non-scaling-stroke" stroke="var(--red)" strokeWidth="2" strokeDasharray="6 5" fill="none"/>
      </svg>
    </div>
    <div className="mq-time"><span>现在</span><span>{ticket.seconds} 秒后</span></div>
    <div className="mq-legend"><span>原方案剩 {before.waiting} 份</span><span>新方案剩 {plan.waiting} 份</span></div>
    <details><summary>逐秒查看新方案</summary><TickTable rows={plan.rows}/></details>
  </figure>;
}

function Repair(){
  const [workers,hire]=useState(0);
  const [rate,setRate]=useState(12);
  const [checked,check]=useState(false);
  const plan=replay(practice,workers,rate);
  const fault=problem(practice,plan);
  const diff=plan.capacity-rate;
  return <section id="repair">
    <div className="arl-kicker">02 · 动手修复</div>
    <h2>已经积了 40 份，再给你 10 秒</h2>
    <p>方案要让队伍在接下来 10 秒内清空。可以在写答案之前限制生成速度，也可以加租训练工位。这里把一个工位想成一台帮忙的机器，每秒能多处理 3 份。</p>
    <ol>
      <li>不能丢答案。每秒还得生成至少 <b>9 份</b>。</li>
      <li>先找够用的最少工位数，再让这些工位接收尽可能多的新答案。</li>
    </ol>
    <div className="mq-card">
      <div className="mq-spread">
        <h3>试调两项设置</h3>
        <button className="arl-link" onClick={()=>{hire(0);setRate(12);check(false);}}><Icon name="refresh" size={16}/>重置</button>
      </div>
      <p>先把每秒生成调到 8，看看等候数为什么没变。再把速度调到至少 9，试着加租工位。</p>
      <div className="mq-controls">
        {slider('每秒生成',rate,v=>{setRate(v);check(false);},0,practice.ceiling,' 份')}
        {slider('加租训练工位',workers,v=>{hire(v);check(false);},0,workerLimit,' 个')}
      </div>
      <div className="mq-note" role="status">
        <strong>每秒最多训练 8 ＋ {workers} × 3 ＝ {plan.capacity} 份</strong>
        <div>{diff===0?'每秒刚好用完同样多的份数，队伍长度不变。':
          diff<0?'每秒多积 '+(-diff)+' 份，队伍还在变长。':'队伍清空前，每秒最多净减少 '+diff+' 份。'}
          {rate<practice.floor&&' 生成速度低于要求。'}</div>
      </div>
      <Chart ticket={practice} plan={plan}/>
      <div className="mq-actions">
        <button className="arl-btn" type="button" onClick={()=>check(true)}>检查方案</button>
        <details><summary>想要一点提示</summary>
          <p>40 份要在 10 秒内消化，每秒得留出 4 个位置。每秒还要接至少 9 份新答案。算一算，训练速度至少是多少？</p>
          <details><summary>再拆一步</summary>
            <p>训练每秒至少用掉 13 份。原有 8 个位置，每租一个工位增加 3 个。凑够后再扣掉每秒预留的 4 个位置。</p>
          </details>
        </details>
      </div>
      <div role="status">{checked&&<div className="mq-note" data-ok={!fault}>{fault||'修复成功。加租 1 个工位每秒只能用 11 份，达不到 13 份的最低要求。加租 2 个能用 14 份，留出 4 个位置，最多再接 10 份。'}
        {!fault&&<div><a className="arl-link" href="#verify">领取独立工单 <Icon name="arrow" size={17}/></a></div>}
      </div>}</div>
    </div>
    <p>在源头放慢生成速度，叫作<b>背压</b>。已经生成的答案仍然排队。真实训练中还要检查模型版本、分数和整组数据是否可用。</p>
  </section>;
}

function Delivery({ticket,plan}){
  const {temporary}=useLearning();
  return <div className="mq-award">
    <h3><Icon name="seal"/> 独立验收通过</h3>
    <p>{ticket.seconds} 秒共生成 {plan.rate*ticket.seconds} 份，加上原有 {ticket.start} 份，实际训练用掉 {plan.used} 份。训练只开了 {ticket.seconds-1} 秒，每秒最多用 {plan.capacity} 份，空了 {plan.capacity*(ticket.seconds-1)-plan.used} 个位置。</p>
    <p>原方案每秒生成 {ticket.ceiling} 份，不加租工位。你改成每秒生成 {plan.rate} 份，加租 {plan.workers} 个工位。两种方案都经历了第 1 秒的停工。</p>
    <Chart ticket={ticket} plan={plan}/>
    <p>{temporary?'进度只在本次会话中保留，建议下载报告。':'已记入本机修炼手记。报告里附有逐秒记录和在电脑上复现的命令。'}</p>
    <div className="mq-actions">
      <a className="arl-btn" href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(report(ticket,plan))}
        download={'queue-report-'+ticket.id+'.md'}>下载排障报告</a>
      <Link className="arl-link" to="/progress/#evidence">查看修炼手记 <Icon name="arrow" size={17}/></Link>
    </div>
  </div>;
}

function Verify(){
  const {evidence}=useLearning();
  const [ticket,assign]=useState(null);
  const [answers,setAnswers]=useState([]);
  const [error,warn]=useState(null);
  const [plan,finish]=useState(null);
  const heading=useRef();
  function receive(){
    assign(nextTicket(ticket));setAnswers([]);warn(null);finish(null);
    requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));
  }
  function submit(e){
    e.preventDefault();
    const mistake=checkAnswers(ticket,answers);
    warn(mistake);
    if(mistake){
      e.currentTarget.elements.namedItem('entry'+mistake[0]).focus();
      return;
    }
    finish(replay(ticket,...answers.slice(0,2).map(readNumber)));
    recordEvidence('queue');
    requestAnimationFrame(()=>{
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:'start'});
    });
  }
  return <section id="verify" data-ticket={ticket?.id}>
    <div className="arl-kicker">03 · 独立验收{evidence.queue&&' · 已通过'}</div>
    <h2 ref={heading} tabIndex={-1}>如果第 1 秒训练暂停了呢？</h2>
    <p>换一组数据。第 1 秒训练程序在重启，所有工位都停工。生成端一直在写答案。第 2 秒开始才可以训练。</p>
    <div className="mq-card">
      <div className="mq-spread">
        <h3>{ticket?'工单 '+pad(ticket.id):'不用电脑也能做'}</h3>
        <button type="button" className={ticket?'arl-link':'arl-btn'} onClick={receive}>
          {ticket?<><Icon name="refresh" size={17}/>换一组数据</>:'领取工单'}
        </button>
      </div>
      {!ticket?<p>独立算出工位数、生成速度和训练用量。三项都对后可以下载报告。</p>:
        plan?<Delivery {...{ticket,plan}}/>:
        <form onSubmit={submit}>
          <p>已有 <b>{ticket.start} 份</b>在等。要在 <b>{ticket.seconds} 秒</b>内清空，包含停工的第 1 秒。每秒先生成再训练，不能丢弃。</p>
          <ul>
            <li>每秒固定生成 <b>{ticket.floor} 到 {ticket.ceiling} 份</b>，包括第 1 秒。</li>
            <li>恢复后每秒最多训练 <b>{ticket.base} 份</b>。每加租一个工位，每秒多用 <b>{ticket.extra} 份</b>。最多加租 {workerLimit} 个。</li>
          </ul>
          {['最少加租几个工位？','租这么多时，每秒最多生成几份？','按这个方案，训练共用掉几份？'].map((label,i)=>
            <label key={i} className="mq-field">
              <span>{label}</span>
              <input name={'entry'+i} autoComplete="off" inputMode="numeric" maxLength={4} placeholder="填整数" value={answers[i]??''}
                aria-invalid={error?.[0]===i} aria-describedby={error?.[0]===i?'mq-hint':undefined}
                onChange={e=>{const v=[...answers];v[i]=e.target.value;setAnswers(v);warn(null);}}/>
              {error?.[0]===i&&<small id="mq-hint" role="alert">{error[1]}</small>}
            </label>)}
          <button className="arl-btn" type="submit">提交验收</button>
          <details>
            <summary>如何把暂停的一秒算进去？</summary>
            <p>总共生成了 {ticket.seconds} 秒，但训练只有 {ticket.seconds-1} 秒。先按最低速度算出总共要用掉多少份，再看看几个工位能在 {ticket.seconds-1} 秒内做完。最后试着每秒多生成一份，还来得及吗？</p>
          </details>
        </form>}
    </div>
  </section>;
}

function Code(){
  const url=useBaseUrl('/labs/queue_mission.py');
  return <section id="code">
    <div className="arl-kicker">04 · 可选工程挑战</div>
    <h2>让程序替你找方案</h2>
    <p>在电脑上<a download="queue_mission.py" href={url}>下载 queue_mission.py</a>。只需要 Python 3.10 或更新版本，无需 GPU。第一次运行脚本可以先看<Link to="/foundations/#python">终端使用说明</Link>。</p>
    <ol>
      <li>在下载目录打开终端，运行 <code>python3 queue_mission.py</code>。原方案的等待量从 40 涨到 80。Windows 可以把 <code>python3</code> 换成 <code>py</code>。</li>
      <li>在命令末尾加 <code>--workers 2 --rate 10</code>。核对最后一行，等候应该变成 0。</li>
      <li>打开脚本，修改 <code>my_plan</code> 函数，让它按工单自动选择工位数和速度。保存后运行 <code>python3 queue_mission.py --check</code>。原函数只会沿用旧方案，目标是让 11 组检查全部通过。</li>
    </ol>
    <details>
      <summary>写完再对照参考实现</summary>
      <p>外层循环从少到多试工位，内层从快到慢试生成。两层都用整数。取最后一行的等候数，第一次清空就返回。如果租满工位也不够，用 <code>None</code> 表示无解。</p>
      <pre><code>{reference}</code></pre>
    </details>
    <p className="arl-note">这是简化的队列回放。固定每秒生成数，假设工位提速可以相加。实际系统还要测请求长度、机器开销和版本延迟。浏览器只记录上面的独立验收，电脑上的测试结果由你自己核对。</p>
    <div className="mq-spread"><Link className="arl-link" to="/systems/3/#lab">系统 03 · 试试版本限制</Link>
      <Link className="arl-link" to="/world/?realm=mill">去百工坊挑战 <Icon name="arrow" size={17}/></Link></div>
  </section>;
}

export default function Missions(){
  const anchors=useBrokenLinks();
  steps.forEach(([id])=>anchors.collectAnchor(id));
  return <Layout title="宗门任务一 · 修复训练队列积压" description="从逐秒日志读出瓶颈，试着调节答案生成速度和训练工位数。用一组新工单独立验收，再写 Python 自动找出方案。">
    <main className="mq-page">
      <Intro title="修复训练队列积压" eyebrow="宗门任务一 · 百工坊">AI 写答案太快，训练程序用不完。你来接班，让排队的答案在限时内全部用上。</Intro>
      <div className="arl-wrap study-shell">
        <nav className="study-nav" aria-label="任务步骤">
          <strong>百工坊 · 排障</strong>
          <ol>{steps.map(([id,name],i)=><li key={id}><a href={'#'+id}><span>{pad(i+1)}</span>{name}</a></li>)}</ol>
          <Link className="arl-link" to="/progress/#evidence"><Icon name="book" size={17}/>实操验收</Link>
        </nav>
        <div><Diagnose/><Repair/><Verify/><Code/></div>
      </div>
    </main>
  </Layout>;
}
