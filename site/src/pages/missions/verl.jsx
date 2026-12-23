import React,{useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import MissionShell from '../../academy/MissionShell';
import {Icon,pad} from '../../academy/common';
import {useLearning} from '../../academy/useLearning';
import {recordEvidence} from '../../academy/learning.js';
import {normalize} from '../../academy/missionGrpo.js';
import {audit,checkAnswers,nextTicket,options,rawUrl,report,scale,solution,sourceUrl,tickets} from '../../academy/missionVerl.js';
import '../../academy/MissionVerl.css';

const steps=[['diagnose','找差别'],['repair','试补丁'],['verify','独立验收'],['code','改源码']];
const practice=tickets[0];
const value=(scores,c)=>scale(scores,c).advantages[0].toFixed(3);

function Diagnose(){
  const [choice,pick]=useState(null);
  return <section id="diagnose">
    <div className="arl-kicker">01 · 找差别</div>
    <h2>同样两对两错，为什么一个算出 1，另一个算出 0.866？</h2>
    <p>同一道题答四次，分数依次是 <b>1、1、0、0</b>。第一份比均分 0.5 高出 0.5 分。想知道它好得有多明显，还要看这组分数相差多少。衡量分散程度的数叫<b>标准差</b>。把高出的分数除以它，就能估算这里的<b>优势</b>。</p>
    <p>在<Link to="/missions/grpo/">任务五</Link>里，我们用全组份数来算标准差。打开训练框架 <b>verl</b>，同一组分数却给了不同的优势。把两张计算单并排放好，找出从哪一行开始不同。</p>
    <div className="mq-card">
      <h3>第一份答卷 · 两种算法</h3>
      <table className="mq-table">
        <thead><tr><th>计算步骤</th><th>任务五</th><th>固定版 verl</th></tr></thead>
        <tbody>
          <tr><th scope="row">高出均分</th><td>0.5</td><td>0.5</td></tr>
          <tr><th scope="row">偏差平方和</th><td>1</td><td>1</td></tr>
          <tr><th scope="row">除以几</th><td>4</td><td>3</td></tr>
          <tr><th scope="row">标准差约</th><td>0.500</td><td>0.577</td></tr>
          <tr><th scope="row">优势约</th><td>{normalize(practice.scores).advantages[0].toFixed(3)}</td><td>{value(practice.scores,1)}</td></tr>
        </tbody>
      </table>
      <p>任务五遇到全组同分就直接把优势记为 0，其余情况直接除以标准差。固定版 verl 则把标准差加上很小的 0.000001 再除，避免除以零。</p>
      <details><summary>1 和 0.577 怎么来的？</summary>
        <p>每份分数减去均分，得到 0.5、0.5、−0.5、−0.5。每个数乘自己，四个 0.25 加起来刚好是 1，这就是偏差平方和。</p>
        <p>任务五用 1 除以 4 得到 0.25。哪个正数乘自己等于 0.25？是 0.5，这一步叫开平方。换成 1 除以 3，再开平方，就约为 0.577。</p>

      </details>
      <p><b>两份结果不同，先去源码里查什么？</b></p>
      <div className="mv-pick">{['先查分数有没有加错','先查算标准差时除以几','先查第一份有没有多得分'].map((name,i)=>
        <button type="button" key={name} aria-pressed={choice===i} onClick={()=>pick(i)}>{name}</button>)}</div>
      <div role="status">{choice!==null&&<div className="mq-note" data-ok={choice===1}>{choice===1?
        <>找到了。四份都参与计算。第一处差异出在分母，分别用了 4 和 3。<div><a className="arl-link" href="#repair">去看这一行代码 <Icon name="arrow" size={17}/></a></div></>:
        '两边的原始分数、均分和偏差平方和都一样。沿表格往下看，第一次出现不同数字的是哪一步？'}</div>}</div>
    </div>
  </section>;
}

function Repair(){
  const [mode,choose]=useState(0);
  const [ran,run]=useState(false);
  const log=audit(practice)[mode];
  const plan=options[mode];
  return <section id="repair">
    <div className="arl-kicker">02 · 动手改一行</div>
    <h2>加一种算法，还要让昨天的实验能重现</h2>
    <p>在<a href={sourceUrl+'#L350-L359'}>固定版 verl 的第 353 行</a>，<code>torch.std(scores_tensor)</code> 负责算这一组的标准差。<code>scores_tensor</code> 装着这组分数，<code>torch.std</code> 是 PyTorch 提供的计算工具。</p>
    <p>它有个设置叫 <code>correction</code>（校正量）。计算分母时，用<b>总份数减去校正量</b>。根据 <a href="https://docs.pytorch.org/docs/stable/generated/torch.std.html">PyTorch 的说明</a>，省略时默认减 1。</p>
    <ul>
      <li>老实验照旧调用，4 − 1 ＝ 3，用的是样本标准差。</li>
      <li>新实验显式打开开关，4 − 0 ＝ 4，用的是总体标准差。</li>
    </ul>
    <div className="mq-card">
      <h3>竹隐林 · 修改预演</h3>
      <p>现在两列都用 verl 的计算方式，保留 0.000001，只改标准差的分母。新算法得到的优势约为 0.999998，显示到小数点后三位是 1.000。</p>
      <p>一次小改动叫一份补丁。先点「运行对照」，看看现有做法卡在哪里。再换一种补丁，让两次调用都符合要求。</p>
      <div className="mv-mode">{options.map(({label},i)=>
        <button type="button" key={i} aria-pressed={mode===i} onClick={()=>{choose(i);run(false);}}>
          <span>{i+1} 号</span>{label}
        </button>)}</div>
      <div className="mv-preview">
        <div><small>老实验 · 默认</small><b>4 − {plan.off} ＝ {4-plan.off}</b></div>
        <div><small>新实验 · 打开开关</small><b>4 − {plan.on} ＝ {4-plan.on}</b></div>
      </div>
      <button className="arl-btn" type="button" onClick={()=>run(true)}>运行对照</button>
      <div role="status">{ran&&<>
        <table className="mq-table">
          <thead><tr><th>第一份优势</th><th>期望</th><th>这次算出</th></tr></thead>
          <tbody>
            <tr><th scope="row">默认</th><td>0.866</td><td>{log.off}</td></tr>
            <tr><th scope="row">打开开关</th><td>1.000</td><td>{log.on}</td></tr>
          </tbody>
        </table>
        <div className="mq-note" data-ok={log.ok}>
          {log.ok?<>两次都通过。旧实验仍算出 0.866，新实验可以主动选到 1.000。<div><a className="arl-link" href="#verify">换份数据来验收 <Icon name="arrow" size={16}/></a></div></>:
            mode===0?'老实验正常，新实验打开开关后仍然除以 3。开关还没起作用。':
              '新实验对了，老实验却从 0.866 变成了 1.000。没有改设置的人也会受影响。'}
        </div>
      </>}</div>
    </div>
    <details><summary>为什么不直接关闭原来的标准化？</summary>
      <p>在这一版里，把 <code>norm_adv_by_std_in_grpo</code> 设为 <code>False</code> 会跳过除法。第一份只剩 1 − 0.5 ＝ 0.5，和上面两种结果都不同。本题始终启用标准化，且每组至少两份有效答卷。只有一份时会进入源码的单独分支。</p>
    </details>
  </section>;
}

function Delivery({ticket}){
  const {temporary}=useLearning();
  const [correction,divisor,patch]=solution(ticket);
  const first=value(ticket.scores,correction);
  return <div className="mq-award">
    <h3><Icon name="seal"/> 独立验收通过</h3>
    <p>这次{ticket.on?'打开开关':'沿用默认值'}，用 {ticket.scores.length} − {correction} ＝ {divisor} 做分母，第一份的优势约为 {first}。只有 {patch} 号补丁通过了默认和打开开关两项检查。</p>
    <p>{temporary?'进度仅在本次会话保留，请下载报告。':'已记入本机修炼手记。报告包含全部答卷的优势、复算命令和源码位置。'}</p>
    <div className="mq-actions">
      <a className="arl-btn" download={'verl-report-'+ticket.id+'.md'} href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(report(ticket))}>下载验收报告</a>
      <Link className="arl-link" to="/progress/#evidence">查看修炼手记 <Icon name="arrow" size={16}/></Link>
      <a className="arl-link" href="#code">在电脑上生成练习版 <Icon name="arrow" size={16}/></a>
    </div>
  </div>;
}

function Verify(){
  const {evidence}=useLearning();
  const [ticket,assign]=useState(null);
  const [issue,warn]=useState(null);
  const [passed,finish]=useState(false);
  const heading=useRef();
  function receive(){
    assign(nextTicket(ticket));warn(null);finish(false);
    heading.current.focus({preventScroll:true});
  }
  function submit(e){
    e.preventDefault();
    const form=e.currentTarget;
    const mistake=checkAnswers(ticket,[0,1,2].map(i=>form.elements.namedItem('entry'+i).value));
    warn(mistake);
    if(mistake){form.elements.namedItem('entry'+mistake[0]).focus();return;}
    finish(true);recordEvidence('verl');
    requestAnimationFrame(()=>{
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:'start'});
    });
  }
  return <section id="verify" data-ticket={ticket?.id}>
    <div className="arl-kicker">03 · 独立验收{evidence.verl&&' · 已通过'}</div>
    <h2 ref={heading} tabIndex={-1}>换一组分数，哪份补丁能交付？</h2>
    <div className="mq-card">
      <div className="mq-spread">
        <h3>{ticket?'工单 '+pad(ticket.id):'先读要求，再核对两列'}</h3>
        <button type="button" className={ticket?'arl-link':'arl-btn'} onClick={receive}>
          {ticket?<><Icon name="refresh" size={16}/>换一组数据</>:'领取工单'}
        </button>
      </div>
      {!ticket?<p>只用减法和对照表就能完成。三个数字都填对后可下载报告。</p>:
        passed?<Delivery ticket={ticket}/>:
        <form key={ticket.id} autoComplete="off" onSubmit={submit} onChange={()=>warn(null)}>
          <p>同一道题共 <b>{ticket.scores.length} 份</b>答卷，得分依次是 {ticket.scores.join('、')}。这次<b>{ticket.on?'要打开新开关，使用总体标准差':'使用旧调用，保持默认设置'}</b>。</p>
          <p>还要从三个候选补丁里挑一个。要求第一份优势在默认时约为 <b>{value(ticket.scores,1)}</b>，打开开关后约为 <b>{value(ticket.scores,0)}</b>。两列要同时符合要求。</p>
          <table className="mq-table">
            <thead><tr><th>补丁编号</th><th>默认</th><th>打开开关</th></tr></thead>
            <tbody>{audit(ticket).map(row=><tr key={row.id}><th scope="row">{row.id}</th><td>{row.off}</td><td>{row.on}</td></tr>)}</tbody>
          </table>
          {['这次调用的校正量是几？','偏差平方和除以几？','交付几号补丁？'].map((label,i)=>
            <label key={i} className="mq-field">
              <span>{label}</span>
              <input name={'entry'+i} inputMode="numeric" maxLength={2} placeholder="填整数" aria-invalid={issue?.[0]===i}
                aria-describedby={issue?.[0]===i?'mv-hint':undefined}/>
              {issue?.[0]===i&&<small id="mv-hint" role="alert">{issue[1]}</small>}
            </label>)}
          <button type="submit" className="arl-btn">提交验收</button>
          <details><summary>只需要查一列吗？</summary>
            <p>先按这一次调用的条件算出校正量和分母。再核对补丁。即使你自己只打算用一种设置，其他人也可能要复现之前的实验。看同一行左右两格是否都对。</p>
          </details>
        </form>}
    </div>
  </section>;
}

function Code(){
  const script=useBaseUrl('/labs/verl_mission.py');
  return <section id="code">
    <div className="arl-kicker">04 · 可选工程挑战</div>
    <h2>在一份真实源码副本上动手</h2>
    <p>准备一个空文件夹，放入<a download="verl_mission.py" href={script}>练习脚本 verl_mission.py</a>。用 Python 3.10 或更新版本，在这个文件夹里打开<Link to="/foundations/#python">终端</Link>。Windows 可以把 <code>python3</code> 换成 <code>py</code>。</p>
    <pre><code>{'python3 verl_mission.py\npython3 verl_mission.py --check'}</code></pre>
    <p>先对照 0.866 和 1.000，再检查 10 组分数，其中有一组人人同分。脚本用 Python 自带的统计工具复算，不用装显卡或训练框架。</p>
    <h3>第一步 · 保存原文，另存副本</h3>
    <p>打开 <a href={rawUrl}>verl 的 core_algos.py 原文</a>，用浏览器另存为同名文件，放进刚才的文件夹。检查文件名末尾没有多余的 .txt。复制一份叫 <code>my_try.py</code>，只改这个副本。已经有固定版仓库也可以从 <code>verl/trainer/ppo/</code> 复制原文。</p>
    <h3>第二步 · 改两处，给旧实验留条路</h3>
    <p>在副本里搜索 <code>def compute_grpo_outcome_advantage(</code>，找到<a href={sourceUrl+'#L300-L307'}>原文第 300 行开始的函数</a>。在参数列表最后的 <code>config</code> 一行下面插入这两行，保留四个空格的缩进。</p>
    <pre><code>{'    *,\n    population_std: bool = False,'}</code></pre>
    <p>星号要求新开关必须按名字传入。默认值 <code>False</code> 表示沿用旧算法。调用时显式写 <code>population_std=True</code> 才会换算法。</p>
    <p>只在这个函数里，把 <code>torch.std(scores_tensor)</code> 换成下面的表达式。保留等号左边的内容。文件里还有另一处相同写法，不要全部替换。</p>
    <pre><code>{'torch.std(scores_tensor, correction=0 if population_std else 1)'}</code></pre>
    <h3>第三步 · 检查你改的范围</h3>
    <pre><code>python3 verl_mission.py --source core_algos.py --compare my_try.py</code></pre>
    <p>脚本先核对固定版 <a href={sourceUrl}>c147f56</a> 的原文，再检查副本能否编译、程序结构是否和参考修改相同。注释和空行不会影响结果。不同写法即使效果相同，也可能需要自己对照。想看参考文件时再运行下面这条命令。</p>
    <pre><code>python3 verl_mission.py --source core_algos.py</code></pre>
    <p>它会在当前目录新建 <code>core_algos_lesson.py</code>。同名文件存在时会停止，不覆盖原件。用编辑器比较两份文件，还可以确认其他函数里的标准差算法没有被改动。</p>
    <p className="arl-note">本次网页验收只记录工单。电脑练习核对了公式和源码结构，不会执行下载的源码。这里改的是普通 GRPO 函数，另外的向量化实现和训练配置没有接入新参数。真实训练还要测试调用路径、数据分组与数值精度。</p>
    <div className="mq-spread">
      <Link className="arl-link" to="/docs/advanced/objectives/">进阶 07 · 回看标准差和训练目标</Link>
      <Link className="arl-link" to="/docs/frameworks/verl/intro/">继续读 verl 的训练流程 <Icon name="arrow" size={16}/></Link>
      <Link className="arl-link" to="/world/?realm=bamboo">回竹隐林核对操作记录 <Icon name="arrow" size={16}/></Link>
    </div>
  </section>;
}

export default function Verl(){
  return <MissionShell id="verl" steps={steps}
    description="对照同一组答卷的两个优势，在固定版 verl 副本里添加可选的标准差算法，保留原实验的默认结果。"
    intro="同样四份答卷，算出的优势却不同。查清差别，加一个让新旧实验都能用的开关，再亲手改一份真实的源文件。">
    <Diagnose/><Repair/><Verify/><Code/>
  </MissionShell>;
}
