import React,{useState} from 'react';
import {sourceURL} from '../verlProject/sourceTrail';
import {initialWork,links,baseline,distribute,gradeDistribution,schedules,gradePipeline} from './parallel.js';
import './Parallel.css';

export function Distributed({onGrade}){
  const [work,setWork]=useState(initialWork);
  const [selected,select]=useState(null);
  const [bandwidth,setBandwidth]=useState(links[0]);
  const [ms,setMs]=useState('');
  const plan=distribute(work,bandwidth);
  function swap(index){
    if(selected===null){select(index);return;}
    const next=[...work];
    [next[index],next[selected]]=[work[selected],work[index]];
    setWork(next);
    select(null);
  }
  return <>
    <section className="eng-block">
      <h3>同样是两份答卷，为什么一张卡等了 12 毫秒？</h3>
      <p>加法助手有时只答一个数字，有时写出很长的推理。我们把八份答卷分给四张显卡，每张卡用两份答卷计算模型该怎么改。这叫<b>数据并行</b>。</p>
      <p className="eng-note">教学模拟。每份答卷上的数字是计算所需的毫秒数。同一卡上的两份依次算完，四张卡同时开工。等最晚的卡算完，大家才一起汇总调整方向。这一步通信叫 AllReduce。</p>
      <p>先别调顺序。卡 1 算 8 + 7，卡 4 算 2 + 1。相差的 12 毫秒里，卡 4 能做什么？再试试把带宽翻倍，看看这段等待缩短了吗。</p>
      <fieldset className="eng-options">
        <legend>每张卡每秒能发多少数据？</legend>
        {links.map(n=><button type="button" key={n} data-bandwidth={n} aria-pressed={bandwidth===n}
          onClick={()=>setBandwidth(n)}>{n===30?'原网':'换网'} · {n} GB/s</button>)}
      </fieldset>
      <p>现在试着<b>点两张答卷，互换位置</b>。每卡仍算两份。看斜线表示的等待能否完全消失。</p>
      <div className="par-key"><span>计算</span><span>等待</span><span>汇总</span></div>
      {plan.loads.map((cost,i)=><div className="par-card" key={i}>
        <div className="par-pair">
          <b>卡 {i+1}</b>
          {[2*i,2*i+1].map(j=><button type="button" data-work={work[j]} key={j} onClick={()=>swap(j)}
            aria-label={'卡 '+(i+1)+'，耗时 '+work[j]+' 毫秒的答卷'} aria-pressed={selected===j}>{work[j]}</button>)}
        </div>
        <div>
          <div className="par-bar" aria-hidden="true">
            {[cost,plan.wait[i],plan.sync].map((n,k)=><span key={k} style={{width:100*n/baseline.elapsed+'%'}}/>)}
          </div>
          <div className="par-legend">算 {cost}　等 {plan.wait[i]}　汇总 {plan.sync} 毫秒</div>
        </div>
      </div>)}
      <div className="par-tools">
        <span role="status">{selected===null?'点一份开始交换。':'已选 '+work[selected]+' 毫秒的答卷。再点一次可取消。'}</span>
        <button type="button" className="eng-action" onClick={()=>{setWork(initialWork);select(null);}}>恢复原顺序</button>
      </div>
      <p className="eng-note" aria-live="polite">原来每步 {baseline.elapsed} 毫秒。现在最晚的卡算 {plan.last} 毫秒，加上汇总 {plan.sync} 毫秒，<b>每步 {plan.elapsed} 毫秒</b>。</p>
      <details>
        <summary>给我一个换卷提示</summary>
        <p>八份一共 36 毫秒，分给四张卡，每卡最好正好 9 毫秒。恢复原顺序，把卡 1 的 7 和卡 4 的 1 互换。剩下两张卡怎么分？</p>
      </details>
      <details>
        <summary>汇总的 4 毫秒是怎样估出来的？</summary>
        <p>设每张卡的梯度有 80 MB。梯度记录模型各参数该怎么调。用环形 AllReduce 时，四张卡首尾相连，先分段相加，再把结果传给所有卡。两段各发 3 次，每次 20 MB，共发 {plan.sent} MB。</p>
        <p>按十进制单位，{bandwidth} GB/s 就是每毫秒 {bandwidth} MB。发送量除以带宽，得到 {plan.sync} 毫秒。假设收发能同时进行，计算和通信不重叠，忽略启动开销。实机要在时间线上找出实际重叠的部分。</p>
      </details>
    </section>
    <section className="eng-block">
      <h3>向同伴交付你的分配方案</h3>
      <p>只有原网可用。把上面的带宽调回 30 GB/s，排好八份答卷，让每张卡都不用等。再写下刚才只换网的对照结果。</p>
      <label className="eng-input">保持原顺序，单把带宽翻倍，每步要几毫秒？
        <input name="networkMs" value={ms} inputMode="numeric" maxLength={3} onChange={e=>setMs(e.target.value)}/>
      </label>
      <p className="eng-muted">当前交付方案为 {bandwidth} GB/s，每步 {plan.elapsed} 毫秒。</p>
      <button type="button" className="eng-submit" onClick={()=>onGrade(...gradeDistribution(work,bandwidth,ms))}>提交配对与对照结果</button>
      <details>
        <summary>到真实 verl 里先查哪里？</summary>
        <p>在 <a href={sourceURL('trainer/ppo/v1/trainer_base.py',1634,1658)}>verl c147f56 的 _balance_batch</a> 里，找到 <code>seq_len</code> 和 <code>batch.reorder</code>。前者记录序列长度，后者按估算的工作量重新分配样本。</p>
        <p>这条训练路径已有负载均衡。先对比各卡工作量和开始汇总的时间。若拖慢的一直是同一张卡，换一批负载相近的数据复测，再查硬件和链路。本练习的固定毫秒数和环形通信仅用于拆解耗时。</p>
      </details>
    </section>
  </>;
}

function PipelineTrace({plan}){
  const [id,pick]=useState(3);
  const group=plan.groups[id-1];
  const span=schedules[0].elapsed;
  return <>
    <div className="par-clock">
      <div className="par-scale" aria-hidden="true"><span>0 秒</span><span>6</span><span>12</span><span>{span} 秒</span></div>
      {[false,true].map(train=><div className="par-lane" key={String(train)}>
        <b>{train?'训练':'作答'}</b>
        <div aria-hidden="true">
          {plan.groups.filter(g=>!train||g.used).map(g=><span key={g.id} data-dropped={!g.used} data-focus={g.id===id}
            style={{gridColumn:(train?g.check+1:g.start+1)+' / span '+(train?2:1)}}>{g.id}</span>)}
        </div>
      </div>)}
    </div>
    <p className="eng-muted">一小格是 1 秒，两条时间线上的数字是组号。划掉表示写完了却没用上。选一组查它的去向。</p>
    <div className="par-select" role="group" aria-label="按组号核对版本">
      {plan.groups.map(g=><button type="button" key={g.id} aria-pressed={id===g.id} onClick={()=>pick(g.id)}
        aria-label={'第 '+g.id+' 组，'+(g.used?'已用':'淘汰')}>{g.id}</button>)}
    </div>
    <div className="par-detail" aria-live="polite">
      <b>第 {id} 组 · {group.used?'接收':'整组淘汰'}</b>
      <div>第 {group.start} 秒用 v{group.version} 开写，第 {group.ready} 秒写完。等 {group.check-group.ready} 秒后，第 {group.check} 秒取出，模型已到 v{group.current}。</div>
      <div>版本差 {group.current} − {group.version} = {group.lag}。{group.used?'符合要求，训练到第 '+group.end+' 秒。':'超出上限，作答花的 1 秒也要算进成本。'}</div>
    </div>
  </>;
}

export function AsyncSampling({onGrade}){
  const [windowSize,change]=useState(1);
  const [used,setUsed]=useState('');
  const [decision,choose]=useState('');
  const plan=schedules.find(p=>p.limit===windowSize);
  return <>
    <section className="eng-block">
      <h3>一边训练，一边写下一题</h3>
      <p>加法助手要练六道题。每道题试答两次，组成一组。作答机每秒写一组，这叫采样。训练机用一组要 2 秒，用完就发布一版新模型。</p>
      <p>如果等新模型发布后再写下一题，两台机器总有一台闲着。<b>异步采样</b>让作答机提前开工。但写得太早，等轮到训练时，答案可能来自太旧的模型。</p>
      <p className="eng-note">教学模拟。初始模型为 v7，第 7 版。每组用开写时的版本答到底。训练机按交卷顺序取组，取出时最多允许落后 1 版，超过就整组淘汰。</p>
      <p>把正在写、排队和训练中的组都算作<b>在途</b>。从 1 组调到 4 组，跟踪第 3 组。再试 2 组，看能否既提速又保住全部六组。</p>
      <fieldset className="eng-options">
        <legend>最多允许几组在途？</legend>
        {schedules.map(({limit})=><button type="button" key={limit} data-window={limit} aria-pressed={windowSize===limit}
          onClick={()=>change(limit)}>{limit} 组{limit===1?' · 同步':''}</button>)}
      </fieldset>
      <PipelineTrace plan={plan}/>
      <p className="eng-note" aria-live="polite">从第一组开写到全部处理完共 <b>{plan.elapsed} 秒</b>，训练 {plan.used} 组，淘汰 {plan.discarded} 组。有效吞吐为 {plan.used} ÷ {plan.elapsed} ≈ <b>{plan.throughput.toFixed(3)} 组/秒</b>。</p>
      <details>
        <summary>想复算这张图？先看同一秒内的处理顺序</summary>
        <p>先发布刚练完的新版本，再接收刚写完的答卷。训练机空了就从队首取一组，过期就立刻取下一组。最后，若作答机空闲且有在途名额，就用最新版本开写。</p>
        <p>忽略发布、传输与淘汰耗时，不补写过期的组。两台机器一直独立可用。严格同步时每组花 1 + 2 秒，六组共 18 秒。只训练四组就提前收工，不能算同等工作量的加速。</p>
      </details>
    </section>
    <section className="eng-block">
      <h3>选一个能让六组都参加训练的最快方案</h3>
      <p>把上面的在途上限设为你要交付的值。当前选中 <b>{windowSize} 组</b>，用了 {plan.elapsed} 秒。</p>
      <label className="eng-input">回看上限为 4 组时，六组中实际训练了几组？
        <input name="usedGroups" inputMode="numeric" maxLength={2} value={used} onChange={e=>setUsed(e.target.value)}/>
      </label>
      <fieldset className="eng-options">
        <legend>另一组用 v12 开写，写完时已到 v13，取用时是 v14。仍只允许落后 1 版，怎么办？</legend>
        {[['accept','接收，写完时只差一版'],['discard','隔离整组，取用时已落后两版']].map(([key,text])=>
          <button type="button" key={key} data-lag={key} aria-pressed={decision===key} onClick={()=>choose(key)}>{text}</button>)}
      </fieldset>
      <button type="button" className="eng-submit" onClick={()=>onGrade(...gradePipeline(windowSize,used,decision))}>提交调度方案</button>
      <details>
        <summary>能把练习中的上限直接填进 verl 吗？</summary>
        <p>先分清在途组数和版本差。前者限制发多少任务，后者决定写完还能不能用。实机还要比较被淘汰的题是否偏长或偏难，并在同一验证集上检查学习效果。</p>
        <p><a href={sourceURL('trainer/ppo/v1/streaming_dataloader.py',1108,1116)}>verl c147f56 的 drop 分支</a>看的是题目标记的步号。它用当前步减标记步再加 1，超过阈值才淘汰。这里用实际模型版本相减，不能照抄同一个数字。</p>
      </details>
    </section>
  </>;
}
