import React, {useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import MissionShell from '../../academy/MissionShell';
import {Icon,pad} from '../../academy/common';
import {Options,slider} from '../../academy/StudyTools';
import {useLearning} from '../../academy/useLearning';
import {recordEvidence} from '../../academy/learning.js';
import {bestPlan,blocker,checkAnswers,nextTicket,report,simulate,tickets} from '../../academy/missionRecovery.js';
import '../../academy/MissionRecovery.css';

const practice=tickets[0];
const goal=bestPlan(practice);
const steps=[['diagnose','选存档'],['repair','试着续跑'],['verify','独立验收'],['code','改代码']];
const reference=`def my_plan(ticket):
    best = None
    for step, valid, committed in ticket.saves:
        if valid == SHARDS and committed:
            if best is None or step > best:
                best = step
    if best is None:
        return None
    first = best * ticket.size + 1
    redo = (ticket.done - best) * ticket.size
    return best, first, redo`;

function Log({ticket}){
  return <table className="mq-table" aria-label="本次存档检查清单">
    <thead><tr><th scope="col">第几步</th><th scope="col">完好文件</th><th scope="col">已提交？</th></tr></thead>
    <tbody>{ticket.saves.map(({step,valid,committed})=><tr key={step}>
      <th scope="row">{step}</th><td>{valid}</td><td>{committed?'是':'否'}</td>
    </tr>)}</tbody>
  </table>;
}

function Diagnose(){
  const [pick,choose]=useState(null);
  const right=pick===goal.step;
  return <section id="diagnose">
    <div className="arl-kicker">01 · 看现场</div>
    <h2>文件都在，就能读档吗？</h2>
    <p>把训练想成一场游戏。模型每学完一批答案就前进一步。偶尔存一次档，存下模型学到的内容、下次从哪里读数据等信息。这种存档也叫<b>检查点</b>（Checkpoint）。</p>
    <div className="mq-card mr-lab">
      <h3>归档塔 · 模拟停机记录</h3>
      <p>1,024 张显卡合作训练。这里假设每张卡各存一个文件。整套存档要过两道检查。</p>
      <ol>
        <li>同一步的 <b>1,024 个文件</b>现在都完好。存好以后也可能损坏。</li>
        <li>保存程序已正式<b>提交</b>这一步。哪怕文件都写完了，也可能没来得及做最后确认。</li>
      </ol>
      <Log ticket={practice}/>
      <p><b>从第几步恢复，既可靠又能少重算？</b></p>
      <Options label="选择最近的可靠存档" values={practice.saves.map(s=>[s.step,'第 '+s.step+' 步'])} value={pick} set={choose}/>
      <div role="status">{pick!=null&&<div className="mq-note" data-ok={right}>
        {right?'选对了。第 11 步只有 1,023 个完好文件，第 12 步还没有提交。能用的两份里，第 10 步比第 8 步多保住两步。':
          blocker(practice.saves.find(s=>s.step===pick))||'可以恢复。再找一找，有没有步数更大的存档也通过了两道检查？'}
        {right&&<div><a className="arl-link" href="#repair">去接上训练进度 <Icon name="arrow" size={17}/></a></div>}
      </div>}</div>
    </div>
  </section>;
}

function Repair(){
  const [step,load]=useState(goal.step);
  const [first,read]=useState(57);
  const state=simulate(practice,step,first);
  const {error,saved,packs,offset}=state;
  const right=!error&&offset===0&&step===goal.step;
  return <section id="repair">
    <div className="arl-kicker">02 · 动手修复</div>
    <h2>训练用到了第 52 包，为什么从第 53 包接着读还会漏？</h2>
    <p>答案按包送来，编号从 1 开始。每一步用掉 4 包，第一步用 1～4，第二步用 5～8。停机前算完了 <b>13 步</b>，用完了第 52 包。送数据的程序手快，已经提前读到第 56 包。</p>
    <p>重启后，内存里的进度和提前读的包都消失了。原始数据还在，可以从任意一包重新读。你的任务是接上<b>存档里</b>的进度。</p>
    <div className="mq-card mr-lab">
      <div className="mq-spread">
        <h3>恢复模拟器</h3>
        <button className="arl-link" type="button" onClick={()=>{load(goal.step);read(57);}}><Icon name="refresh" size={16}/>重置</button>
      </div>
      <p>先用第 10 步存档。把起点从 57 调回 53，再往前调。看下方哪些包被漏掉，哪些包用重了。</p>
      <Options label="选择要加载的存档" values={practice.saves.map(s=>[s.step,'存档 '+s.step])} value={step} set={load}/>
      {!error&&<>
        {slider('重启后从第几包开始？',first,read,33,57,' 号')}
        <div className="mq-spread">
          <button type="button" className="arl-link" disabled={first===33} onClick={()=>read(first-1)}>往前一包</button>
          <button type="button" className="arl-link" disabled={first===57} onClick={()=>read(first+1)}>往后一包</button>
        </div>
      </>}
      <div role="status">
        <div className="mq-note" data-ok={right}>
          {error||<>这份存档已经用过 {step} × 4 ＝ {saved} 包。{offset>0?
            '从第 '+first+' 包读会漏掉 '+offset+' 包。再把起点往前移。':
            offset<0?'从第 '+first+' 包读会重复用 '+(-offset)+' 包。把起点往后移。':
            '从第 '+first+' 包读就接上了。要重算 '+(state.used-saved)+' 包。'+
              (right?'第 53～56 包之前只读过，这次才第一次参加训练。':'换个更晚的可靠存档，看看能不能少重算一些。')}</>}
          {right&&<div><a className="arl-link" href="#verify">领取独立工单 <Icon name="arrow" size={17}/></a></div>}
        </div>
      </div>
      {!error&&<figure className="mr-packs">
        <figcaption>第 1～32 包都已存好。下面逐包检查第 33～56 包。</figcaption>
        <div>{packs.slice(32).map((state,i)=><span key={i} data-pack={state}><b>{i+33}</b>{state}</span>)}</div>
      </figure>}
    </div>
    <p><b>重算和重复有什么区别？</b>重算的包曾经用过，那次学习结果已经随停机丢失，再学一遍才能补回来。标成“重复”的包已经在存档里学过一次，又学一次就会多算。</p>
    <details><summary>原先调用过外部工具，也能直接重做吗？</summary>
      <p>训练可以回到第 10 步，外部系统不会跟着回退。比如第 11 步发出过一笔订单，先拿原来的订单号查回执，确认是否已经下单。查不清就暂停处理，避免重复下单。</p>
    </details>
  </section>;
}

function Delivery({ticket}){
  const {temporary}=useLearning();
  const {step,first,redo}=bestPlan(ticket);
  return <div className="mq-award">
    <h3><Icon name="seal"/> 独立验收通过</h3>
    <p>恢复第 {step} 步，保住 {step} × {ticket.size} ＝ {first-1} 包。从第 {first} 包续跑。</p>
    <p>停机前算完 {ticket.done} 步。退回 {ticket.done-step} 步，重算 {ticket.done-step} × {ticket.size} ＝ {redo} 包。另有 {ticket.fetched-ticket.done*ticket.size} 包只提前读过，这次首次参加训练。</p>
    <p>{temporary?'当前进度只在本次会话里保留，建议下载报告。':'已记入本机修炼手记。报告附有每份存档的检查结果和复现命令。'}</p>
    <div className="mq-actions">
      <a className="arl-btn" href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(report(ticket))}
        download={'recovery-report-'+ticket.id+'.md'}>下载排障报告</a>
      <Link className="arl-link" to="/progress/#evidence">查看修炼手记 <Icon name="arrow" size={17}/></Link>
    </div>
  </div>;
}

function Verify(){
  const {evidence}=useLearning();
  const [ticket,assign]=useState(null);
  const [answers,setAnswers]=useState([]);
  const [error,warn]=useState(null);
  const [passed,finish]=useState(false);
  const heading=useRef();
  function receive(){
    assign(nextTicket(ticket));setAnswers([]);warn(null);finish(false);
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
    finish(true);
    recordEvidence('recovery');
    requestAnimationFrame(()=>{
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:'start'});
    });
  }
  return <section id="verify" data-ticket={ticket?.id}>
    <div className="arl-kicker">03 · 独立验收{evidence.recovery&&' · 已通过'}</div>
    <h2 ref={heading} tabIndex={-1}>换你值班，能少重算几包？</h2>
    <p>一套可靠存档需要同一步的 1,024 个完好文件和提交标记。选步数最大的可靠存档，按原顺序续跑。包从 1 开始编号。</p>
    <div className="mq-card">
      <div className="mq-spread">
        <h3>{ticket?'工单 '+pad(ticket.id):'手机上也能做'}</h3>
        <button type="button" className={ticket?'arl-link':'arl-btn'} onClick={receive}>
          {ticket?<><Icon name="refresh" size={17}/>换一组数据</>:'领取工单'}
        </button>
      </div>
      {!ticket?<p>给你一张新的存档清单，独立算出三个数就能下载报告。注意清单可能没有按步数排序。</p>:
        passed?<Delivery ticket={ticket}/>:
        <form onSubmit={submit}>
          <p>每步用 <b>{ticket.size} 包</b>，中断前算完了 <b>{ticket.done} 步</b>。送数据的程序提前读到了第 {ticket.fetched} 包。</p>
          <Log ticket={ticket}/>
          {['恢复到第几步？','从第几包开始接着读？','有几包需要重算？'].map((label,i)=>
            <label key={i} className="mq-field">
              <span>{label}</span>
              <input name={'entry'+i} autoComplete="off" inputMode="numeric" maxLength={4} placeholder="填整数" value={answers[i]??''}
                aria-invalid={error?.[0]===i} aria-describedby={error?.[0]===i?'mr-hint':undefined}
                onChange={e=>{const v=[...answers];v[i]=e.target.value;setAnswers(v);warn(null);}}/>
              {error?.[0]===i&&<small id="mr-hint" role="alert">{error[1]}</small>}
            </label>)}
          <button className="arl-btn" type="submit">提交验收</button>
          <details><summary>容易把三个进度混起来？</summary>
            <p>先算存档里已经学过几包，加 1 就是起点。再算停机前实际学过几包，减去存档里的包数就是重算量。提前读到但没学过的包不计入重算。</p>
          </details>
        </form>}
    </div>
  </section>;
}

function Code(){
  const url=useBaseUrl('/labs/recovery_mission.py');
  return <section id="code">
    <div className="arl-kicker">04 · 可选工程挑战</div>
    <h2>让恢复程序自己挑选存档</h2>
    <p>在电脑上<a download="recovery_mission.py" href={url}>下载 recovery_mission.py</a>。用 Python 3.10 或更新版本，标准库就够了。打开下载目录的<Link to="/foundations/#python">终端</Link>，Windows 可把 <code>python3</code> 换成 <code>py</code>。</p>
    <pre><code>{'python3 recovery_mission.py\npython3 recovery_mission.py --step 10 --first 57\npython3 recovery_mission.py --step 10 --first 41'}</code></pre>
    <p>逐行运行。第一次直奔第 12 步，存档没有提交。第二次选对存档，却跳过了 16 包。第三次重算 12 包，另外 4 包第一次用上。</p>
    <p>打开脚本，修改 <code>my_plan</code>。返回恢复步数、首包编号、重算包数。万一没有可靠存档，返回 <code>None</code>，交给人来决定是否从头训练。保存后运行 <code>python3 recovery_mission.py --check</code>，争取通过 11 组测试。</p>
    <details><summary>写完再看参考实现</summary>
      <p>逐行读清单，只在文件完好且提交过时更新当前最大的步数。循环结束仍然没找到，就停止恢复。</p>
      <pre><code>{reference}</code></pre>
    </details>
    <p className="arl-note">这是纸面推演和本机模拟，无需显卡。网页记录独立验收，脚本结果请在本机核对。这里假设输入顺序固定，保存的状态能一起读回。真实系统的文件数量由保存方式决定，还要验证优化器、随机状态和恢复后的训练结果。</p>
    <div className="mq-spread"><Link className="arl-link" to="/docs/advanced/recovery/">工程 10 · 实测中途断档</Link>
      <Link className="arl-link" to="/world/?realm=tower">去归档塔挑战 <Icon name="arrow" size={17}/></Link></div>
  </section>;
}

export default function RecoveryMission(){
  return <MissionShell id="recovery" steps={steps}
    description="选出最近一次可靠的训练存档，调整重启后的第一包数据，找出被重复或遗漏的输入。用 Python 对照恢复结果。"
    intro="训练突然停了！从上次存档继续，哪些数据得重算？先看存档清单，再亲手把进度接上。">
    <Diagnose/><Repair/><Verify/><Code/>
  </MissionShell>;
}
