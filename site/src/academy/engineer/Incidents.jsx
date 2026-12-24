import React,{useState} from 'react';
import {sourceURL,revision} from '../verlProject/sourceTrail.js';
import {samples,replay,dutyVerdict,budgets,job,ledger,memoryVerdict} from './incidents.js';
import {stationById,issueLink} from './route.js';
import './Incidents.css';

function Choices({id,question,options,value,choose}){
  return <fieldset className="eng-options" data-inc={id}>
    <legend>{question}</legend>
    {options.map(([key,label])=><button key={key} type="button" aria-pressed={value===key}
      data-value={key} onClick={()=>choose(key)}>{label}</button>)}
  </fieldset>;
}

function Ticket({station,date,children}){
  const {issue}=stationById(station);
  return <div className="eng-note">
    <a href={issueLink(issue)} target="_blank" rel="noreferrer">
      查看 verl 工单 #{issue} ↗</a> · {date}
    <p>{children}</p>
  </div>;
}

const examples=samples.map(replay);

function Mark({result}){
  return <span>{result.token===null?'没找到':<code>{result.token}</code>} · {result.score} 分</span>;
}

function Replay({compared,show}){
  const [text,edit]=useState('68');
  const trial=replay(text);
  return <section className="eng-block">
    <h3>用同样的四份答卷重判</h3>
    <p>回到加法助手。17 + 51 的标准答案是 68。下面是教学样本，每份只看最后的答卷文字，答对得 1 分。</p>
    <p>严格规则找四个井号和空格后面的数字，例如 <code>#### 68</code>。宽松规则尝试取最后一个数字。注意答案后面还有没有别的数字。</p>
    <ol className="inc-sheets">
      {examples.map(({strict,flexible},i)=><li key={samples[i]}>
        <div><b>第 {i+1} 份</b> <code>{samples[i]}</code></div>
        <div className="inc-scores"><span>严格　<Mark result={strict}/></span>
          {compared&&<span>宽松　<Mark result={flexible}/></span>}</div>
      </li>)}
    </ol>
    {!compared&&<button className="eng-action" type="button" data-inc="compare" onClick={show}>保持答卷不变，再用宽松规则判一次</button>}
    <div role="status">{compared&&<p className="eng-note">严格判对 1 份，宽松判对 3 份。这期间没有更新模型。多给的两分，真的都该给吗？</p>}</div>
    <details>
      <summary>自己写一句话，试试两种判法</summary>
      <label className="eng-input">模型的最终答卷
        <input value={text} onChange={e=>edit(e.target.value)} maxLength={120} autoComplete="off"/>
      </label>
      <div className="inc-scores" role="status"><span>严格　<Mark result={trial.strict}/></span><span>宽松　<Mark result={trial.flexible}/></span></div>
      <p className="eng-muted">先输入 <code>#### 68</code>，再追加 <code>。检查了 2 次。</code> 看看。两种提取方式都会对照字符串 68，英文句点也可能被当成数的一部分。</p>
    </details>
    <p className="eng-muted">浏览器按 <a target="_blank" rel="noreferrer" href={sourceURL('experimental/reward_loop/reward_score/gsm8k.py',20,72)}>verl {revision.slice(0,7)} 的评分函数 ↗</a> 模拟取数和判分。原帖使用的版本可能不同。</p>
  </section>;
}

export function Duty({onGrade}){
  const [compared,show]=useState(false);
  const [sample,pick]=useState(null);
  const [action,choose]=useState(null);
  return <>
    <section className="eng-block">
      <h3>值班第一件事，保留原始答卷</h3>
      <p>模型的分数突然很低。先别急着重跑训练，留住题目、原回答、参考答案和判卷程序的版本。这样就能只换判卷方法，看同一份答卷得几分。</p>
      <Ticket station="duty" date="2025 年 6 月 23 日">
        在小学数学题集 GSM8K 上，发帖人报告 Qwen2.5-Math-7B-Instruct 的严格判分准确率为 0%，宽松判分为 91.9%。只看这两个数，无法确定每份答卷究竟错在哪里。
      </Ticket>
    </section>
    <Replay compared={compared} show={()=>show(true)}/>
    {compared&&<section className="eng-block">
      <h3>给下一位值班同学留个结论</h3>
      <Choices id="sample" question="哪份答案算错了，却被宽松规则判对？"
        options={samples.map((_,i)=>[i+1,'第 '+(i+1)+' 份'])} value={sample} choose={pick}/>
      <Choices id="action" question="怎样确认问题，又能和昨天的成绩比较？"
        options={[['restart','直接重新训练，看分数能不能涨'],['split','交给判卷同学，保留严格分，单独记录格式并人工核对数值'],['replace','用宽松分替换今天的分数，和昨天的严格分比较']]}
        value={action} choose={choose}/>
      <button className="eng-submit" type="button" data-inc="duty-submit" onClick={()=>onGrade(...dutyVerdict(sample,action))}>提交工单结论</button>
    </section>}
  </>;
}

function Budget({value,choose}){
  const {peak,batches,left,safe}=ledger(value);
  return <section className="eng-block">
    <h3>做个只改一项的显存实验</h3>
    <p>以下数字为教学假设。把长句切成的小段叫词元。显卡一轮处理的词元越多，通常要保存越多中间结果。现在要让一张卡学完 48 份答卷，每份含题目共 1,000 个词元。</p>
    <p>显卡有 80 GiB，常驻数据和其他开销按 58 GiB 算。每轮每多处理 1,000 个词元，暂时多占 1 GiB。轮末释放这部分空间，最后只更新一次模型。</p>
    <p className="eng-note">目标是留出至少 4 GiB 余量，同时尽量少分几轮。每轮尽量装满，最后一轮处理剩下的答卷。</p>
    <Choices id="budget" question="每轮每张卡最多处理多少词元？"
      options={budgets.map(n=>[n,n.toLocaleString('en-US')])} value={value} choose={choose}/>
    <div className="inc-ledger" data-safe={safe} role="status">
      <div className="inc-meter" aria-hidden="true">
        <span style={{width:job.fixed/job.capacity*100+'%'}}/>
        <span style={{width:(Math.min(job.capacity,peak)-job.fixed)/job.capacity*100+'%'}}/>
      </div>
      <b>预计需要 {job.fixed} + {peak-job.fixed} = {peak} GiB</b>
      <p>{left<0?'超过容量 '+(-left)+' GiB，第一轮就会失败。':
        '还剩 '+left+' GiB，'+(safe?'达到余量要求。':'余量不够。')}</p>
      <small>计划分 {batches.length} 轮，每轮份数为 {batches.join(' + ')}。虚线右侧是要预留的 4 GiB。</small>
    </div>
    <p className="eng-muted">这是简化估算。真实峰值还和长度分布、并行方式及其他进程有关，轮数少也未必更快。</p>
    <details>
      <summary>真机上怎样量峰值？</summary>
      <p>在每张训练卡的进程里，围住一次真实更新来测。下面是插入位置示意，用项目自己的更新函数替换中间的注释。</p>
      <pre className="eng-code">{'import torch\ngpu = torch.cuda\ngpu.synchronize()\ngpu.reset_peak_memory_stats()\n# 在这里执行一次更新\ngpu.synchronize()\nprint(gpu.max_memory_allocated() / 2**30)\nprint(gpu.max_memory_reserved() / 2**30)'}</pre>
      <p>第一行结果是张量占用峰值，第二行是分配器管理的显存峰值，单位都是 GiB。两项有重叠，不能相加。还应对照整卡占用和失败日志。</p>
      <p><a href="https://docs.pytorch.org/docs/stable/notes/cuda.html#memory-management" target="_blank" rel="noreferrer">PyTorch 显存管理说明 ↗</a></p>
    </details>
  </section>;
}

export function Memory({onGrade}){
  const [stage,pick]=useState(null);
  const [tokens,choose]=useState(budgets[0]);
  const [verify,plan]=useState(null);
  return <>
    <section className="eng-block">
      <h3>先找到显卡在哪一步装不下了</h3>
      <Ticket station="memory" date="2025 年 4 月 1 日">
        发帖人用 8 张 H100 训练 140 亿参数的模型。旧版 verl 0.3.0.rc0 在一张卡上报了显存不足，也叫 OOM。下方按原帖整理了函数顺序和数字。
      </Ticket>
      <pre className="eng-code">{'update_actor()  更新作答模型\n  update_policy()  调整作答策略\n    loss.backward()  反向传播，计算梯度\n      CUDA out of memory\n\n显卡 0 · 总量 79.10 GiB\n当时空闲 5.23 GiB\n这次申请 5.71 GiB'}</pre>
      <p>从报错向上找最近的操作。申请量比当时空闲量多 0.48 GiB。还要看缓存能否复用和下一步的开销，仅凭这一刻的数字，无法保证省出 0.48 GiB 就能跑完。</p>
      <Choices id="stage" question="哪一步申请显存失败？"
        options={[['generate','模型生成答案'],['backward','反向传播，算该怎么改参数'],['save','把模型存到磁盘']]} value={stage} choose={pick}/>
      <details>
        <summary>发帖人后来怎样处理？</summary>
        <p>他同时调整了训练批量、更新批量、单卡每小批份数和每题生成次数，随后报告可以运行。四项一起变，无法据此认定是哪一项单独解决了问题。</p>
        <p>原帖还开启了动态组批。面对长短不同的答卷，可关注每张卡一次处理多少词元，见 <a href={sourceURL('workers/config/actor.py',162,163)} target="_blank" rel="noreferrer">本课固定版本的配置说明 ↗</a>。</p>
      </details>
    </section>
    <Budget value={tokens} choose={choose}/>
    <section className="eng-block">
      <h3>拿什么证据验收？</h3>
      <Choices id="verify" question="如何验证调低词元上限是否管用？"
        options={[['once','挑一份短答卷，只要能跑一次就结单'],['change','同时换模型、减数据，再看有没有报错'],['repeat','固定同一批长短样本，只改上限，多次核对各卡峰值、完成份数和耗时']]}
        value={verify} choose={plan}/>
      <button className="eng-submit" type="button" data-inc="memory-submit" onClick={()=>onGrade(...memoryVerdict(stage,tokens,verify))}>提交排查方案</button>
    </section>
  </>;
}
