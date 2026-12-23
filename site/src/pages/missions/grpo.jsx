import React,{useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import MissionShell from '../../academy/MissionShell';
import {Icon,pad} from '../../academy/common';
import {recordEvidence} from '../../academy/learning.js';
import {useLearning} from '../../academy/useLearning';
import {checkAnswers,contribution,nextTicket,report,round,rules,sample,solution,train} from '../../academy/missionGrpo.js';
import '../../academy/MissionGrpo.css';

const steps=[['diagnose','给答案打分'],['repair','训练模型'],['verify','独立验收'],['code','写代码']];
const first=sample();
const percent=p=>(p*100).toFixed(1)+'%';
const signed=n=>n>0?'+'+round(n):String(round(n));
const reference=`def my_advantages(scores):
    avg = mean(scores)
    std = pstdev(scores)
    if std == 0:
        return [0.0] * len(scores)
    return [(s - avg) / std for s in scores]


def my_term(ratio, advantage):
    clipped = min(1.2, max(0.8, ratio))
    return min(ratio * advantage, clipped * advantage)`;

function Diagnose(){
  const [marks,mark]=useState([null,null,null,null]);
  const wrong=marks.findIndex((n,i)=>n!==null&&n!==first.scores[i]);
  const left=marks.filter(n=>n===null).length;
  const passed=wrong===-1&&!left;
  return <section id="diagnose">
    <div className="arl-kicker">01 · 明镜湖试卷</div>
    <h2>同一道题答四次，你来判卷</h2>
    <p>题目是 <b>6 ＋ 1 等于几？</b> 小模型只会选 7 或 9，起初各有一半机会。它已经独立答了四次。答对给 1 分，答错给 0 分。点每张卷子下面的分数。</p>
    <div className="mq-card">
      <div className="mq-spread"><h3>第一组 · 四次作答</h3>
        <button className="arl-link" onClick={()=>mark([null,null,null,null])}><Icon name="refresh" size={16}/>重新判卷</button>
      </div>
      <div className="mg-papers">{first.answers.map((answer,i)=>
        <div key={i} data-wrong={wrong===i}>
          <span>第 {i+1} 份</span><b>答 {answer}</b>
          <div role="group" aria-label={'第 '+(i+1)+' 份打分'}>{[0,1].map(n=>
            <button key={n} aria-pressed={marks[i]===n} onClick={()=>mark(marks.map((v,j)=>j===i?n:v))}>{n} 分</button>)}</div>
          {passed&&<strong>优势 {signed(first.advantages[i])}</strong>}
        </div>
      )}</div>
      <div role="status"><div className="mq-note" data-ok={wrong<0}>
        {wrong>=0?'再看第 '+(wrong+1)+' 份。6 ＋ 1 ＝ 7，这份答的是 '+first.answers[wrong]+'，应该得几分？':
          left?'还有 '+left+' 份没判。分数可以改，没判的会先空着。':
            <>四份共 2 分，均分是 0.5。本组每隔 0.5 分算一格。答 7 的高出一格，优势为 +1。答 9 的低一格，优势为 −1。</>}
      </div></div>
      {passed&&<a href="#repair" className="arl-link">给它一次学习机会 <Icon name="arrow" size={16}/></a>}
    </div>
    <h3>高出 0.5 分，为什么写成 +1？</h3>
    <p>回想<Link to="/journey/5/#lab">藏卷阁</Link>里算过的分差。这里再给差距定一把尺子，叫<b>标准差</b>。这一组每份离均分都刚好 0.5 分，所以一格是 0.5 分。高出一格记 +1，低一格记 −1。这个带正负号的数叫<b>优势</b>。</p>
    <p>GRPO（组相对策略优化）让同一道题的答案互相比较。模型根据这组反馈，调整下一次选每个答案的概率。四份全都同分时，分不出谁更好，这次就不推它往任何方向走。</p>
    <details><summary>四份的分差不一样时，怎么算一格？</summary>
      <p>每份得分减去均分，分别平方，取这四个平方的平均数，再开平方。比如 1、0、0、0，均分是 0.25。平方和是 0.75，除以 4 再开平方得到约 0.433。第一份优势约为 0.75 ÷ 0.433 ＝ 1.732。</p>
      <p>本课用总体标准差。同分时标准差为 0，直接把优势全设成 0。有一份没判完时要先补齐，填 0 会改变比较结果。</p>
    </details>
  </section>;
}

function Probability({p}){
  return <div className="mg-prob">
    <div className="mq-spread"><b>选 7　{percent(p)}</b><span>选 9　{percent(1-p)}</span></div>
    <div aria-hidden="true"><i style={{width:100*p+'%'}}/></div>
  </div>;
}

function Trace({rows,step}){
  return <div className="mg-trace">
    {rows.map(({before,updates},i)=>{
      const n=i===rows.length-1?step:updates.length;
      const p=n?updates[n-1].after:before;
      return <div key={i}><span>第 {i+1} 组</span><div aria-hidden="true"><i style={{width:100*p+'%'}}/></div><b>{percent(p)}</b></div>;
    })}
  </div>;
}

function Trainer(){
  const [rule,select]=useState('honest');
  const [group,setGroup]=useState(0);
  const [step,setStep]=useState(0);
  const rows=train(6,3,rule).slice(0,group+1);
  const row=rows[group],last=row.updates[step-1];
  const p=last?last.after:row.before;
  const complete=step===3&&group===5;
  function advance(){
    if(step<3)setStep(step+1);
    else if(group<5){setStep(0);setGroup(group+1);}
  }
  function reset(){setStep(0);setGroup(0);select('honest');}
  return <div className="mq-card mg-train">
    <div className="mq-spread"><h3>训练台 · 6 ＋ 1</h3>
      <button className="arl-link" onClick={reset}><Icon name="refresh" size={16}/>从头练</button>
    </div>
    <p>先用「答对得分」学三步。再点「练完六组」，换成「全给满分」和「答错得分」，对照最后一行。</p>
    <div className="mg-rules" role="group" aria-label="打分规则">{Object.entries(rules).map(([key,name])=>
      <button key={key} aria-pressed={rule===key} onClick={()=>select(key)}>{name}</button>
    )}</div>
    <div className="mg-batch">
      <div className="mq-spread"><strong>第 {group+1} 组 · 已学 {step} / 3 步</strong><span>答题时选 7 的概率 {percent(row.before)}</span></div>
      <div className="mg-strip">{row.answers.map((answer,i)=>
        <div key={i}><b>答 {answer}</b><span>{row.scores[i]} 分</span><small>{signed(Number(row.advantages[i].toFixed(2)))}</small></div>)}</div>
      <small>最后一行是各份优势，保留最多两位小数。</small>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <Probability p={p}/>
      <div className="mg-feedback">{row.std===0?
        rule==='flat'?'全给满分，四份优势都是 0。即使有错题，模型也看不出差别。':'这一组恰好答了四个相同的数字。没有分差，概率保持不变。':
        step===0?'四份答案已收齐。学一步，看看选 7 的机会会怎么变。':
        last.gradient===0?'这组的推动作用已经停下。下面的裁剪实验可以解释为什么。':
        <>这一步，选 7 从 {percent(last.p)} 变为 {percent(p)}。{rule==='reverse'?'答错反而得分，模型更常猜 9。':'答对得分，模型更常选 7。'}</>}</div>
    </div>
    <div className="mq-actions">
      <button type="button" className="arl-btn" disabled={complete} onClick={advance}>
        {complete?'六组已完成':step<3?'学第 '+(step+1)+' 步':'再答四次'}</button>
      <button type="button" className="arl-link" onClick={()=>{setGroup(5);setStep(3);}} disabled={complete}>练完六组</button>
    </div>
    <div className="mg-chart">
      <strong>选 7 的概率 · 最近一组显示当前进度</strong>
      <Trace rows={rows} step={step}/>
      {complete&&<div className="mq-note"><b>练习前 50.0% → 现在 {percent(p)}</b><br/>
        {rule==='flat'?'满分没有告诉它什么值得多做。':rule==='reverse'?'它学会了讨好判卷人，却更容易答错。':'同一道题答对的机会变大了。换一道题，仍要重新验证。'}</div>}
    </div>
    <details><summary>查这一组每一步的参数更新</summary>
      {!step?<p>请先学一步。</p>:<>
        <table className="mq-table"><thead><tr><th>第几步</th><th>平均梯度</th><th>新参数</th><th>选 7</th></tr></thead>
          <tbody>{row.updates.slice(0,step).map((s,i)=><tr key={i}><th scope="row">{i+1}</th>
            <td>{s.gradient.toFixed(3)}</td><td>{s.next.toFixed(3)}</td><td>{percent(s.after)}</td></tr>)}</tbody>
        </table>
        <p>模型只有一个可调的数 z。它越大，选 7 的概率 p 越高。梯度表示把 z 稍微调大，训练目标会往哪边变、变多快。把四份梯度取平均后，乘以步长 0.8，加回 z。</p>
        <p>正常打分的第一步，z 从 0 变成 0 ＋ 0.8 × 0.5 ＝ 0.4。代入 p ＝ 1 ÷ (1 ＋ exp(−z))，得到约 59.9%。这里的 exp 是指数函数。</p>
      </>}
    </details>
    <p className="arl-note">切换判分会用同一串固定的随机数，从头重算到当前步骤。改变判分后，后续抽到的答案也可能变化。这里展示模型选 7 的概率，四次作答中猜对的份数会有波动。</p>
  </div>;
}

function Clip(){
  const [good,choose]=useState(true);
  const [current,adjust]=useState(70);
  const advantage=good?1:-1;
  const ratio=current/50;
  const {raw,clipped,term,stopped}=contribution(ratio,advantage);
  return <div className="mq-card mg-clip">
    <h3>单独看一份答案 · 原来有 50% 机会选它</h3>
    <p>先保持现在的 70%。选高分卷，再选低分卷，看同一个概率比怎样产生不同的结果。最后把低分卷拖到 30%。</p>
    <div className="mg-rules" role="group" aria-label="选择练习答卷">
      <button aria-pressed={good} onClick={()=>choose(true)}>高分卷 · +1</button>
      <button aria-pressed={!good} onClick={()=>choose(false)}>低分卷 · −1</button>
    </div>
    <label className="mg-adjust">现在选这份答案的概率　<b>{current}%</b>
      <input type="range" min="10" max="90" step="5" value={current} aria-valuetext={current+'%'} onChange={e=>adjust(Number(e.target.value))}/>
    </label>
    <div className="mg-rules">{[30,50,70].map(n=><button key={n} onClick={()=>adjust(n)}>{n}%</button>)}</div>
    <div className="mg-math" role="status">
      <div>① 概率比　{current} ÷ 50 ＝ <b>{ratio}</b></div>
      <div>② 原始项　{ratio} × ({signed(advantage)}) ＝ <b>{signed(raw)}</b></div>
      <div>③ 裁剪项　{Math.max(0.8,Math.min(1.2,ratio))} × ({signed(advantage)}) ＝ <b>{signed(clipped)}</b></div>
      <div className="mq-note"><b>取较小值，贡献为 {signed(term)}。</b><br/>{stopped?
        good?'高分卷已经更常出现了。继续提高它的概率，这一项也不再变大。':'低分卷已经很少出现了。再减少它的概率，这一项也不再变大。':
        !good&&ratio>1.2?'低分卷反而更常出现。两个负数里，离 0 更远的那个更小。这里仍用原始项。':
          good&&ratio<0.8?'高分卷反而变少了。仍用原始项，保留让它变多的动力。':'现在这两项相等。改变概率，再看看哪个更小。'}</div>
    </div>
  </div>;
}

function Repair(){
  return <section id="repair">
    <div className="arl-kicker">02 · 动手训练</div>
    <h2>模型会越来越常选 7 吗？</h2>
    <p>这里把每四次作答叫作「一组」。每组用这组的四份答案练三步，每步试着调整一次模型。练完后才重新答题。</p>
    <Trainer/>
    <h3>为什么正常打分时，第一组第三步停了？</h3>
    <p>模型会拿现在的概率，除以<b>答题时</b>的概率，这个倍数叫<b>概率比</b>。例如选 7 从 50% 涨到 70%，就变成原来的 1.4 倍。为了不让同一组答案反复推动模型朝一个方向走太远，我们用一种叫<b>裁剪</b>的办法。</p>
    <ol>
      <li>先算原始项，直接用概率比乘以优势。</li>
      <li>再算裁剪项，先把概率比限制在 0.8 到 1.2 之间，再乘优势。</li>
      <li>两项取较小值，得到这份答案对训练目标的贡献。四份贡献的平均值就是这里想提高的目标。</li>
    </ol>
    <Clip/>
    <p>回到第一组。第二步后选 7 的概率约 68.7%，已超过原来 50% 的 1.2 倍。选 9 的概率只剩约 31.3%，低于原来的 0.8 倍。到第三步，四份答案都不再推动更新。<b>裁剪限制的是目标项，实际概率仍能越过这个范围。</b>下一组重新作答时，比较的起点也随之更新。</p>
    <details><summary>程序到底怎样从贡献算出梯度？</summary>
      <p>看选中的那一个数字。答 7 时令 a ＝ 1，答 9 时令 a ＝ 0。用 p 表示当前选 7 的概率。若算这份答案的贡献时原始项胜出或两项相等，对 z 的梯度就是「概率比 × 优势 × (a − p)」。若裁剪项严格更小，贡献变平，梯度为 0。</p>
      <p>正常打分的第一步，概率比都是 1，p 是 0.5。答 7 的两份各给出 1 × 1 × (1 − 0.5) ＝ 0.5。答 9 的两份各给出 1 × (−1) × (0 − 0.5) ＝ 0.5。平均仍是 0.5。这就是上表第一步用的数。</p>
      <p>这里每份答案只选一次，省略了参考模型的 KL 惩罚。多词元回答和完整目标见<Link to="/docs/advanced/objectives/">工程进阶第 07 章</Link>和 <a href="https://arxiv.org/pdf/2402.03300#page=13">DeepSeekMath 第 4.1 节</a>。</p>
    </details>
    <a className="arl-link" href="#verify">换一组数据自己算 <Icon name="arrow" size={16}/></a>
  </section>;
}

function Verify(){
  const {temporary,evidence}=useLearning();
  const [ticket,assign]=useState(null);
  const [answers,setAnswers]=useState([]);
  const [error,warn]=useState(null);
  const [passed,accept]=useState(false);
  const heading=useRef(null);
  const result=ticket&&solution(ticket);
  function receive(){
    assign(nextTicket(ticket));setAnswers([]);warn(null);accept(false);
    heading.current?.focus({preventScroll:true});
  }
  function change(i,value){
    const next=[...answers];next[i]=value;
    setAnswers(next);warn(null);
  }
  function submit(e){
    e.preventDefault();
    const fault=checkAnswers(ticket,answers);
    warn(fault);
    if(fault){
      e.currentTarget.elements.namedItem('entry'+fault[0]).focus();
      return;
    }
    accept(true);
    recordEvidence('grpo');
    requestAnimationFrame(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'start'});});
  }
  return <section id="verify" data-ticket={ticket?.id}>
    <div className="arl-kicker">03 · 独立验收{evidence.grpo&&' · 已通过'}</div>
    <h2 tabIndex={-1} ref={heading}>只核对第一份答案</h2>
    <p>这次换一道题，分数也变了。先用四份算均分，后面三步只追踪第一份。每题都有两个高分和两个低分，标准差已经给出。</p>
    <div className="mq-card">
      <div className="mq-spread">
        <h3>{ticket?'工单 '+pad(ticket.id):'明镜湖 · 新工单'}</h3>
        <button type="button" className={ticket?'arl-link':'arl-btn'} onClick={receive}>{ticket?'换一组数据':'领取工单'}</button>
      </div>
      {!ticket?<p>四个数都核对正确，可以下载计算报告。想先练一遍，可以用上面的高分卷和低分卷比较。</p>:
        passed?<div className="mq-award">
          <h3><Icon name="seal"/> 独立验收通过</h3>
          <p>均分是 {result.avg}。第一份得 {ticket.scores[0]} 分，优势是 {signed(result.advantage)}。概率比是 {ticket.now} ÷ {ticket.old} ＝ {result.ratio}。</p>
          <p>原始项为 {signed(result.raw)}，裁剪项为 {signed(result.clipped)}。较小值是 <b>{signed(result.term)}</b>，代表这一份对目标的贡献。还要看整组的梯度，才能知道参数怎么变。</p>
          <p>{temporary?'进度仅在本次会话保留，建议下载报告。':'已记入本机修炼手记。可以下载报告，在电脑上复算。'}</p>
          <div className="mq-actions">
            <a download={'grpo-report-'+ticket.id+'.md'} className="arl-btn" href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(report(ticket))}>下载计算报告</a>
            <Link className="arl-link" to="/progress/#evidence">查看修炼手记 <Icon name="arrow" size={16}/></Link>
          </div>
          <a href="#code" className="arl-link">试着把这两步写成代码 <Icon name="arrow" size={16}/></a>
        </div>:
        <form onSubmit={submit}>
          <div className="mg-strip">{ticket.scores.map((n,i)=><div key={i} data-focus={i===0}><span>第 {i+1} 份</span><b>{n} 分</b></div>)}</div>
          <p>标准差是 <b>{result.std}</b>。第一份答案的概率从 <b>{ticket.old}%</b> 变为 <b>{ticket.now}%</b>。裁剪范围为 0.8～1.2。可以用「变号」切换正负。</p>
          {['四份的均分','第一份的优势','第一份的概率比','第一份对目标的贡献'].map((label,i)=>
            <div className="mq-field" key={i}>
              <label htmlFor={'mg-'+i}>{i+1}. {label}</label>
              <div className="mg-input">
                {(i===1||i===3)&&<button type="button" aria-label={label+'变号'} onClick={()=>{
                  const raw=(answers[i]||'').trim().normalize('NFKC');
                  change(i,/^[-−]/.test(raw)?raw.slice(1):'-'+raw.replace(/^\+/,''));document.getElementById('mg-'+i)?.focus();
                }}>变号</button>}
                <input id={'mg-'+i} name={'entry'+i} inputMode="decimal" value={answers[i]??''} maxLength={8}
                  autoComplete="off" placeholder="填数字" aria-invalid={error?.[0]===i}
                  aria-describedby={error?.[0]===i?'mg-hint':undefined} onChange={e=>change(i,e.target.value)}/>
              </div>
              {error?.[0]===i&&<small id="mg-hint" role="alert">{error[1]}</small>}
            </div>)}
          <button type="submit" className="arl-btn">提交验收</button>
          <details><summary>记不清顺序了？</summary>
            <p>总分除以 4 得均分。第一份分数减均分，再除以标准差得优势。现在的概率除以旧概率得倍数。最后比较「倍数 × 优势」和「限制后的倍数 × 优势」，取较小值。</p>
          </details>
        </form>}
    </div>
  </section>;
}

function Code(){
  const script=useBaseUrl('/labs/grpo_mission.py');
  const [scale,divide]=useState(false);
  const [min,pick]=useState(false);
  const [ran,check]=useState(false);
  return <section id="code">
    <div className="arl-kicker">04 · 动手写代码</div>
    <h2>把刚才的计算写成两个函数</h2>
    <p>先在手机上补两行。第一行算一份答案的优势，第二行算目标贡献。这里已经排除了同分组，<code>std</code> 表示标准差。<code>min</code> 会取两个数中的较小值。</p>
    <div className="mq-card mg-code">
      <h3>挑两行代码，跑两个例子</h3>
      <p>① 得 1 分，均分 0.5，标准差 0.5。</p>
      <div role="group" aria-label="优势代码">{['score - avg','(score - avg) / std'].map((s,i)=>
        <button key={s} aria-pressed={scale===!!i} onClick={()=>{divide(!!i);check(false);}}><code>{s}</code></button>)}</div>
      <p>② 概率比 1.4，优势 +1。<code>raw</code> 是原始项，<code>clipped</code> 是裁剪项。</p>
      <div role="group" aria-label="贡献代码">{['raw','min(raw, clipped)'].map((s,i)=>
        <button key={s} aria-pressed={min===!!i} onClick={()=>{pick(!!i);check(false);}}><code>{s}</code></button>)}</div>
      <div className="mq-actions"><button className="arl-btn" onClick={()=>check(true)}>核对两个例子</button></div>
      <div role="status">{ran&&<div className="mq-note" data-ok={scale&&min}>
        <div>① 优势为 {(1-0.5)/(scale?0.5:1)}。{scale?'正确。':'这只算出了分差，还要换成几格。'}</div>
        <div>② 贡献为 {min?contribution(1.4,1).term:1.4}。{min?'正确。':'已经超过上界，比较一下两个结果。'}</div>
      </div>}</div>
    </div>
    <h3>在电脑上跑一次自己的版本</h3>
    <p><a href={script} download="grpo_mission.py">下载 grpo_mission.py</a>，使用 Python 3.10 或更新版本即可，无需显卡。第一次运行请先看<Link to="/foundations/#python">终端说明</Link>。Windows 可以把 <code>python3</code> 换成 <code>py</code>。</p>
    <ol>
      <li>在下载目录运行 <code>python3 grpo_mission.py</code>。默认演示用参考实现。对照网页，第一组结束选 7 的概率是 68.7%，第六组结束约为 86.3%。</li>
      <li>加上 <code>--mine</code> 看初始代码跑出的结果。打开文件，修改最前面的 <code>my_advantages</code> 和 <code>my_term</code>。先算整组的优势，再对每份取较小值。记得单独处理同分。</li>
      <li>保存后跑下面两条命令。第一条初始只有 2 组通过，目标是 12 组全过。第二条用你的函数训练，用相邻两点估计斜率，最后几位可能有微小误差。</li>
    </ol>
    <pre><code>{'python3 grpo_mission.py --check\npython3 grpo_mission.py --mine'}</code></pre>
    <details><summary>写完再看参考实现</summary>
      <p>脚本已引入求平均的 <code>mean</code> 和求总体标准差的 <code>pstdev</code>。列表里的 <code>for</code> 表示每份都按相同规则计算。</p>
      <pre><code>{reference}</code></pre>
    </details>
    <p className="arl-note">网页用一个可调参数演示一道题，无法据此判断模型能否解别的题。手记只记录上面的独立验收，手机选代码和电脑测试结果都不会计入。</p>
    <div className="mq-spread">
      <Link className="arl-link" to="/world/?realm=lake">去明镜湖查缺失的分数</Link>
      <Link className="arl-link" to="/missions/verl/">同一组交给 verl 算 <Icon name="arrow" size={16}/></Link>
    </div>
  </section>;
}

export default function Grpo(){
  return <MissionShell id="grpo" steps={steps}
    description="判四份答案，训练一个只选 7 或 9 的小模型。分步观察 GRPO 的组内优势、概率比和裁剪，在 Python 中补全两个函数。"
    intro="教一个只会猜 7 或 9 的小模型做加法。看看它怎样从四份答卷里学习，再试试把对错判反会怎样。">
    <Diagnose/><Repair/><Verify/><Code/>
  </MissionShell>;
}
