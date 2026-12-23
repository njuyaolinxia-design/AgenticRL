import React,{useReducer,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import MissionShell from '../../academy/MissionShell';
import {Icon,pad} from '../../academy/common';
import {useLearning} from '../../academy/useLearning';
import {recordEvidence} from '../../academy/learning.js';
import {tickets,nextTicket,initialRepair,repair,checkAnswers,audit,report,solution} from '../../academy/missionWeights.js';
import '../../academy/MissionWeights.css';

const steps=[['diagnose','看记录'],['repair','修机器'],['verify','独立验收'],['code','改代码']];
const practice=tickets[0];

function Diagnose(){
  const [choice,select]=useState(null);
  return <section id="diagnose">
    <div className="arl-kicker">01 · 看现场</div>
    <h2>三台机器都说收到了，哪台还在用旧版？</h2>
    <p>想象三位老师各有一本答题手册。新版刚发下去，签收了包裹，老师却可能还在翻旧书。AI 用来作答的那套数字叫<b>权重</b>。让机器装好同一版数字，就是这次要做的权重同步。</p>
    <div className="mq-card">
      <h3>云枢关 · 三份试答回执</h3>
      <p>新题要求用第 8 版，写作 <b>v8</b>。刚给每台机器发了一道测试题。看「实际用」这一行，点选要暂停接新题的机器。</p>
      <div className="mw-probes">
        {practice.probes.map((v,i)=><button key={i} type="button" onClick={()=>select(i+1)} aria-pressed={choice===i+1}>
          <b>{i+1} 号机</b><span>收到 v8</span><strong>实际用 v{v}</strong>
        </button>)}
      </div>
      <div role="status">{choice!==null&&<div className="mq-note" data-ok={choice===2}>
        {choice===2?<><b>找到了。</b> 2 号机收到了 v8，试答却用了 v7。先拦下它的新订单，其他两台可以继续工作。
          <div><a className="arl-link" href="#repair">去修 2 号机 <Icon name="arrow" size={16}/></a></div></>:
          choice+' 号机试答用了 v8，符合要求。找找哪台机器收到的版本和实际用的不一样。'}
      </div>}</div>
      <details><summary>看一眼模拟日志</summary>
        <p>received 代表收到了哪版，used 记录实际试答用了哪版。</p>
        <pre>{practice.probes.map((v,i)=>'机'+(i+1)+' received=8 used='+v).join('\n')}</pre>
      </details>
    </div>
  </section>;
}

function Repair(){
  const [state,act]=useReducer(repair,initialRepair);
  const {isolated,loaded,verified,notice}=state;
  const fixed=verified&&!isolated;
  return <section id="repair">
    <div className="arl-kicker">02 · 动手修复</div>
    <h2>怎样让 2 号机安全地重新接单？</h2>
    <p>只操作 2 号机。试试直接装上新模型，看看会发生什么。这里的「暂停」只会挡住新题，机器仍能接收你的测试题。</p>
    <div className="mq-card">
      <div className="mq-spread">
        <h3>2 号机 · 操作台</h3>
        <button className="arl-link" onClick={()=>act('reset')}><Icon name="refresh" size={16}/>重置</button>
      </div>
      <dl className="mw-console">
        <div><dt>接新题</dt><dd>{isolated?'已暂停':'正常'}</dd></div>
        <div><dt>已装入</dt><dd>{loaded?'v8':'v7'}</dd></div>
        <div><dt>最近试答</dt><dd>{verified?'v8':'v7'}</dd></div>
      </dl>
      <div className="mw-controls">
        {[['pause','暂停接单'],['load','装入 v8'],['resume','恢复接单'],['test','发测试题']].map(([key,label])=>
          <button key={key} type="button" disabled={fixed} onClick={()=>act(key)}>{label}</button>)}
      </div>
      <div className="mq-note" role="status">{notice}</div>
    </div>
    <h3>机器修好了，排队的旧答卷怎么算？</h3>
    <p>机器写答案时，另一边还在训练，模型可能又升了几版。这就是一种<b>异步</b>工作方式。要检查之前写好的答案，得看<b>作答当时</b>的记录。</p>
    <p>这一批都是单独的题。训练端现在是 v8，约好最多能落后 <b>1 版</b>。第 1 份用 v7 写成，8 − 7 ＝ 1，刚好可以收下。第 2 份呢？</p>
    <div className="mq-card"><table className="mq-table">
      <thead><tr><th>答卷</th><th>作答版本</th><th>处理</th></tr></thead>
      <tbody>{audit(practice).map(row=><tr key={row.id}>
        <th scope="row">第 {row.id} 份</th><td>{row.version===null?'未知':'v'+row.version}</td><td>{row.reason}</td>
      </tr>)}</tbody>
    </table></div>
    <p>版本超限或记录缺失，先放到一边。把 2 号机换成 v8，不会让过去写的答案也变成 v8。</p>
    <a className="arl-link" href="#verify">换一批自己判断 <Icon name="arrow" size={17}/></a>
  </section>;
}

function Delivery({ticket}){
  const {temporary}=useLearning();
  return <div className="mq-award">
    <h3><Icon name="seal"/> 独立验收通过</h3>
    <p>已找出 {solution(ticket).machine} 号机。等它写完手头的答案，装好 v{ticket.target}，试答确认后恢复接单。以下判断都按每份答卷自己的记录得出。</p>
    <ul>{audit(ticket).map(row=><li key={row.id}>第 {row.id} 份{row.version===null?'':'（v'+row.version+'）'} · {row.reason}</li>)}</ul>
    <p>{temporary?'进度只在本次会话中保留，建议下载报告。':'已记入本机修炼手记。报告附有核对结果和电脑复现命令。'}</p>
    <div className="mq-actions">
      <a className="arl-btn" download={'weights-report-'+ticket.id+'.md'} href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(report(ticket))}>下载排障报告</a>
      <Link className="arl-link" to="/progress/#evidence">查看修炼手记 <Icon name="arrow" size={17}/></Link>
    </div>
  </div>;
}

function Verify(){
  const {evidence}=useLearning();
  const [ticket,assign]=useState(null);
  const [error,warn]=useState(null);
  const [passed,finish]=useState(false);
  const heading=useRef();
  function receive(){
    assign(nextTicket(ticket));warn(null);finish(false);
    requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));
  }
  function submit(e){
    e.preventDefault();
    const form=e.currentTarget;
    const data=new FormData(form);
    const issue=checkAnswers(ticket,Number(data.get('machine')),data.getAll('keep').map(Number));
    warn(issue);
    if(issue){
      const [name,,id]=issue;
      form.querySelector('input[name="'+name+'"]'+(id?'[value="'+id+'"]':'')).focus();
      return;
    }
    finish(true);
    recordEvidence('weights');
    requestAnimationFrame(()=>{
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:'start'});
    });
  }
  return <section id="verify" data-ticket={ticket?.id}>
    <div className="arl-kicker">03 · 独立验收{evidence.weights&&' · 已通过'}</div>
    <h2 ref={heading} tabIndex={-1}>新订单和旧答卷，分别查哪条记录？</h2>
    <div className="mq-card">
      <div className="mq-spread">
        <h3>{ticket?'工单 '+pad(ticket.id):'换一批机器和答卷'}</h3>
        <button type="button" className={ticket?'arl-link':'arl-btn'} onClick={receive}>
          {ticket?<><Icon name="refresh" size={17}/>换一组数据</>:'领取工单'}
        </button>
      </div>
      {!ticket?<p>选出要暂停的机器，再勾出能用于训练的答卷。两步都对，就能下载报告。</p>:
      passed?<Delivery ticket={ticket}/>:
      <form key={ticket.id} autoComplete="off" onSubmit={submit} onChange={()=>warn(null)}>
        <fieldset className="mw-check">
          <legend>新题要求 v{ticket.target}。暂停哪一台？</legend>
          {ticket.probes.map((v,i)=><label key={i}>
            <input type="radio" name="machine" value={i+1}/>
            <span>{i+1} 号机</span><b>试答用 v{v}</b>
          </label>)}
          {error?.[0]==='machine'&&<div className="mq-note" role="alert" data-ok="false">{error[1]}</div>}
        </fieldset>
        <fieldset className="mw-check">
          <legend>旧答卷中，哪些能收？请全部勾出。</legend>
          <p>训练端当前是 <b>v{ticket.target}</b>。{ticket.limit?'最多落后 '+ticket.limit+' 版，刚好到上限也可以。':'只能收同一版。'}每份答卷单独判断，缺记录的先放一边。</p>
          {ticket.versions.map((v,i)=><label key={i}>
            <input type="checkbox" name="keep" value={i+1}/>
            <span>第 {i+1} 份</span><b>{v===null?'缺记录':'作答用 v'+v}</b>
          </label>)}
          {error?.[0]==='keep'&&<div className="mq-note" role="alert" data-ok="false">{error[1]}</div>}
        </fieldset>
        <button className="arl-btn" type="submit">提交验收</button>
        <details><summary>怎么算版本差？</summary>
          <p>用当前版本号减去作答时的版本号。如果当前是 v8，作答用 v6，就落后了 8 − 6 ＝ 2 版。再对照这批答卷允许落后几版。</p>
        </details>
      </form>}
    </div>
  </section>;
}

const reference=`def my_plan(ticket):
    for i, v in enumerate(ticket.probes, 1):
        if v != ticket.target:
            machine = i
            break
    keep = []
    for i, v in enumerate(ticket.versions, 1):
        if v is None:
            continue
        lag = ticket.target - v
        if 0 <= lag <= ticket.limit:
            keep.append(i)
    return machine, keep`;

function Code(){
  const url=useBaseUrl('/labs/weights_mission.py');
  return <section id="code">
    <div className="arl-kicker">04 · 可选工程挑战</div>
    <h2>把两次检查写成 Python</h2>
    <p><a download="weights_mission.py" href={url}>下载 weights_mission.py</a>。只用 Python 3.10 或更新版本。第一次运行可看<Link to="/foundations/#python">终端使用说明</Link>。</p>
    <ol>
      <li>在下载目录运行 <code>python3 weights_mission.py</code>，对照开头的 v8 例子。Windows 可把 <code>python3</code> 换成 <code>py</code>。</li>
      <li>在命令末尾加上 <code>--machine 2 --keep 1 4</code>，表示暂停 2 号机，收下第 1 和第 4 份。</li>
      <li>修改 <code>my_plan</code>，让程序自动找出异常机器并按原顺序列出能收的答卷。运行 <code>python3 weights_mission.py --check</code>，目标是通过 11 组检查。</li>
    </ol>
    <details><summary>写完再对照参考实现</summary>
      <p>每张工单保证只有一台异常。第一次循环看机器试答，第二次看旧答卷。两次都用 <code>enumerate(..., 1)</code> 从 1 开始编号。版本 0 也是有效记录，只有 <code>None</code> 表示缺失。比当前还新的记录也要先核实。</p>
      <pre><code>{reference}</code></pre>
    </details>
    <p className="arl-note">这是教学模拟，每份答案从头到尾使用同一版，只检查版本。实际训练要考虑整组是否齐全、长答案中途有没有换模型，以及模型质量。允许落后几版由具体方案决定。电脑自测结果由你自己核对，手记只收录网页独立验收。</p>
    <div className="mq-spread"><Link className="arl-link" to="/systems/5/#lab">系统 05 · 自己派发下一单</Link>
      <Link className="arl-link" to="/docs/advanced/async/">进阶 05 · 答案写到一半换版怎么办？</Link>
      <Link className="arl-link" to="/world/?realm=gate">去云枢关挑战 <Icon name="arrow" size={17}/></Link></div>
  </section>;
}

export default function Weights(){
  return <MissionShell id="weights" steps={steps}
    description="用试答回执找出旧模型，动手暂停接单、换版和验证，再独立筛选训练可用的答卷。"
    intro="训练程序刚发布新模型。三台写答案的机器都签收了，却有一台还在用旧版。查出是哪台，再看看之前写好的答卷还能不能用。">
    <Diagnose/><Repair/><Verify/><Code/>
  </MissionShell>;
}
