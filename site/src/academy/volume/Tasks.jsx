import React,{useState} from 'react';
import LabTask,{Pick,NumberBox} from './LabTask';
import {capacity,learn,samples,speed} from './model';

const ordinals=Array.from({length:16},(_,i)=>i+1);
const serial=n=>'B03-'+String(n).padStart(2,'0');
const percent=x=>(100*x).toFixed(1)+'%';

export function Mill({send,flow}){
  const [duplicate,repeat]=useState(''),[missing,skip]=useState('');
  const ids=[4,1,14,8,3,9,15,11,1,13,7,12,6,16,10,5];
  const select=(label,value,change)=><label className="vo-number">{label}
    <select value={value} onChange={e=>change(e.target.value)}>
      <option value="">选编号</option>{ordinals.map(n=><option key={n}>{serial(n)}</option>)}
    </select></label>;
  const pass=duplicate===serial(1)&&missing===serial(2);
  return <LabTask {...flow}
    goal="从 16 份回信里找出重复和缺失的编号。"
    stages={[['选重复号',!!duplicate],['选缺失号',!!missing]]}
    hint={!duplicate?'点一下你怀疑重复的编号。':!missing?'在下拉框里选出没收到的编号。':'两个编号都选好了，点「核对名单」。'}
    action="核对名单" ready={!!duplicate&&!!missing}
    judge={()=>send(pass,pass?'16 行只有 15 个不同编号。核对 B03-01 的两份内容，再按 B03-02 查原件，补齐后还要看版本。':'按编号从 01 数到 16。重复的会亮两格，缺少的不会出现在回信中。')}>
    <p>B03-01 到 B03-16 应各有一份。按收到的顺序看，点一个编号，所有同号回信都会亮起。</p>
    <div className="vo-tickets">{ids.map((n,i)=>
      <button type="button" key={i} aria-pressed={duplicate===serial(n)} onClick={()=>repeat(serial(n))}>{serial(n)}</button>)}</div>
    {select('重复的编号',duplicate,repeat)}
    {select('缺失的编号',missing,skip)}
  </LabTask>;
}

export function Kiln({send,flow}){
  const [len,length]=useState(32),[n,set]=useState(12),[rounds,count]=useState('');
  const {pages,free,used,max}=capacity(len,n);
  const pass=n===max&&Number(rounds)===Math.ceil(16/max);
  return <LabTask {...flow}
    goal="把航行簿加到 33 格，试出最多能同时开几艘船，算出最少轮数。"
    stages={[['换成 33 格',len===33],['填入轮数',!!rounds]]}
    hint={len!==33?'先选「33 格」，看看还装得下几艘。':!rounds?'拖滑块试出上限，再填跑完 16 趟的轮数。':'船数和轮数会一起核对，确认后提交。'}
    action="核对容量" ready={len===33&&!!rounds}
    judge={()=>send(pass,pass?'33 格要领 3 页。24 页最多同时开 8 艘，两轮就能收齐 16 趟。':n!==max?'让最后一艘刚好装下，再多一艘就超出。':'16 除以每轮能跑的趟数，余下的也要再开一轮。')}>
    <p>显存共 32 页，已经用掉 8 页。每页能记 16 格，每艘船都按整页领。</p>
    <Pick label="每艘船的航行簿长度" value={len} change={length} options={[[32,'32 格'],[33,'33 格']]}/>
    <div className="vo-pages" aria-hidden="true">{Array.from({length:free},(_,i)=><i key={i} className={i<used?'used':''} style={{opacity:Math.floor(i/pages)%2 ? .65 : 1}}/>)}</div>
    <label className="vo-slider">同时出发 <b>{n}</b> 艘
      <input type="range" aria-label="同时出发的船数" min="1" max="16" value={n} onChange={e=>set(+e.target.value)}/>
    </label>
    <p aria-live="polite" className={used>free?'vo-red':''}>{pages} 页 × {n} 艘 = {used} 页，{used>free?'超出 '+(used-free):'还剩 '+(free-used)} 页。</p>
    <NumberBox label="跑完 16 趟最少几轮" value={rounds} change={count}/>
  </LabTask>;
}

export function Gate({send,flow}){
  const [id,mark]=useState(),[fix,set]=useState();
  const pass=id===3&&fix==='restore';
  return <LabTask {...flow}
    goal="找出混入第 3 批的旧版回信，决定怎样处理。"
    stages={[['选回信',!!id],['选处理方式',!!fix]]}
    hint={!id?'点一条你怀疑用了旧版的回信。':!fix?'读出发记录，再选处理方式。':'回信和处理方式都选好了，可以提交。'}
    action="核对版本" ready={!!id&&!!fix}
    judge={()=>send(pass,pass?'B03-03 旧副本用的是 v1。拿回经过核对的 v2 原件，按原编号只收一次。如果没有原件，才需要用 v2 重采。':id!==3?'核对实际版本，找出偏离 v2 的那行。':'改标签不会改变作答过程。先检查有没有正确版本的原件。')}>
    <p>这一批要求每艘船都用 v2 选路。12 条回信已通过，还剩下这 4 条。</p>
    <Pick label="编号 · 实际使用的版本" value={id} change={mark}
      options={[2,2,1,2].map((v,i)=>[i+1,serial(i+1)+' · v'+v])}/>
    {id&&<><p className="vo-note" role="status">出发记录中有 {serial(id)} 已核验的 v2 原件{id===3?'，当前回信来自旧副本':'，和当前回信一致'}。</p>
      <Pick label="如何处理旧副本" value={fix} change={set} options={[['rename','把标签改成 v2'],['restore','隔离旧副本，取回 v2 原件'],['keep','两份都收']]}/></>}
  </LabTask>;
}

export function Lake({send,flow}){
  const [step,run]=useState(0),[rate,setRate]=useState(1),[why,choose]=useState();
  const row=learn(step,rate).at(-1);
  return <LabTask {...flow}
    goal="跑完 8 批试航，判断小船有没有学会看路况选方向。"
    stages={[['跑完 8 批',step===8],['选判断依据',!!why]]}
    hint={step<8?'还剩 '+(8-step)+' 批，点「再跑一批」或「跑完八批」。':!why?'切换两种策略看差别，再选判断依据。':'确认你用来判断的证据，再提交。'}
    action="提交判断" ready={step===8&&!!why}
    judge={()=>send(why===2,why===2?'按得分更新后，固定试题从 136 次答对增至 220 次。只试航不更新仍是 136 次。这是一次固定条件对照。':'分别看看两条绕行概率，再比同一套试题。单批分数会波动。')}>
    <p>问津渡要两桨靠岸，绕礁得 0 分。这里每趟只选一次方向，遇礁绕行或开阔直行得 +1 分，选错得 −1 分。</p>
    <Pick label="策略" value={rate} change={setRate} options={[[1,'按得分更新'],[0,'暂停更新']]}/>
    <div className="vo-note" aria-live="polite">
      <b>第 {step} / 8 批{step?'　·　本批走对 '+row.hits+' / 16 趟':''}</b>
      {[['有礁石时绕行',row.rock],['开阔时绕行',row.open]].map(([label,p])=>
        <div className="vo-meter" key={label}>{label}<span><i style={{width:percent(p)}}/></span>{percent(p)}</div>)}
      固定试题　<strong>{row.test} / 256</strong>（原先 136）
    </div>
    <div className="vo-actions">
      <button type="button" disabled={step===8} onClick={()=>run(step+1)}>再跑一批</button>
      <button type="button" disabled={step===8} onClick={()=>run(8)}>跑完八批</button>
      <button type="button" onClick={()=>run(0)}>回到起点</button>
    </div>
    <p>切到「暂停更新」能看到从第一批起就不学习的结果。两种策略用同一组 256 道题评估，试题得分不参与训练。</p>
    <Pick label="哪些变化能说明小船学会了看路况？" value={why} change={choose}
      options={[[1,'最后一批得分高就够了'],[2,'遇礁更爱绕行、开阔更少绕行，固定试题也进步'],[3,'两种水面都更爱绕行']]}/>
  </LabTask>;
}

export function Bamboo({send,flow}){
  const [action,choose]=useState(),[receipt,decide]=useState();
  const pass=action==='lookup'&&receipt==='original';
  return <LabTask {...flow}
    goal="处理一次领货超时，让仓库只扣 1 份补给，并拿到有效单据。"
    stages={[['选处理方式',!!action],['选入账单据',!!receipt]]}
    hint={!action?'选一个处理办法，观察库存变化。':!receipt?'看完库存变化，再选入账单据。':'核对扣货次数和单据后提交。'}
    action="核对账目" ready={!!action&&!!receipt}
    judge={()=>send(pass,pass?'按同一编号取回单据，库存 19。重试工具前，要查操作是否已经发生。':'想办法让库存只从 20 变成 19，发货和回信是两件事。')}>
    <p>仓库原有 20 份补给。小船用单号 B03-02 申请领货，等了 3 秒还没收到回信。</p>
    <Pick label="你先做什么" value={action} change={x=>{choose(x);decide();}} options={[['retry','换新单号再领一次'],['lookup','按原单号查仓库'],['ignore','把超时记成失败']]}/>
    {action&&<><p className="vo-note" role="status">{action==='lookup'?'仓库有原单，已出库 1 份。库存 19，回信途中丢失。':action==='retry'?'新旧两笔都已扣货。库存 18，产生重复操作。':'系统显示失败，仓库实际仍扣了 1 份。'}</p>
      <Pick label="用哪一张单据入账" value={receipt} change={decide} options={[['original','取回原单据一次'],['new','再开一张单据']]}/></>}
  </LabTask>;
}

export function Tower({send,flow}){
  const [version,load]=useState(),[batch,resume]=useState('');
  const pass=version===4&&+batch===5;
  return <LabTask {...flow}
    goal="断电后选最近的可靠存档，找出训练该从哪一批继续。"
    stages={[['选存档',!!version],['填起始批次',!!batch]]}
    hint={!version?'先检查三份存档，选一份用来恢复。':!batch?'填上恢复后要采样的第一批编号。':'确认没有漏学或重复学习，再提交。'}
    action="核对恢复点" ready={!!version&&!!batch}
    judge={()=>send(pass,pass?'用 v4 从第 5 批继续。最后把第 5 至 8 批的动作、奖励和参数与连续运行逐项比较。':version!==4?'先排除不完整的存档，再取最近的一份。':'存档包含刚学完的那一批。下一批才是尚未学习的。')}>
    <p>共 8 批，每批 16 趟。每学完一批就存档，恢复时要求存档完整、校验通过且已提交。</p>
    <Pick label="可见的存档" value={version} change={load}
      options={[[3,'v3 · 完整，校验通过，已提交'],[4,'v4 · 完整，校验通过，已提交'],[5,'v5 · 少了抽签状态，未提交']]}/>
    {version&&<div className="vo-note" role="status">{version===5?'无法核对完整性。':<>恢复后已有 {16*version} 条训练记录。还要再收 {128-16*version} 条。</>}</div>}
    <NumberBox label="从第几批开始采样" value={batch} change={resume}/>
  </LabTask>;
}

export function Peak({send,flow}){
  const [id,set]=useState(),[rate,count]=useState('');
  const result=speed(samples[0].times,samples[1].times,128);
  const pass=id===1&&+rate===result.after;
  return <LabTask {...flow}
    goal="找出处理同样 128 条数据、结果一致且更快的方案，算出它每秒能处理几条。"
    stages={[['选方案',!!id],['填每秒条数',!!rate]]}
    hint={!id?'对照有效条数、输出和耗时，选出提速方案。':!rate?'取三次耗时的中间值，算出每秒有效条数。':'确认已把毫秒换算成秒，再提交。'}
    action="核对提速" ready={!!id&&!!rate}
    judge={()=>send(pass,pass?'甲的中位耗时从 100 降至 80 毫秒。每秒从 '+result.before+' 增至 '+result.after+' 条，吞吐提高 25%，耗时减少 20%。':id!==1?'查一查有没有漏交、少测或改变结果。':'把甲的三次耗时从小到大排序，再用中间值算每秒条数。')}>
    <p>以下是模拟测量的耗时，单位为毫秒。每组测 3 次，按从小到大排序，取中间值。</p>
    <div className="vo-bench">{samples.map((row,i)=>
      <div key={row.name}><b>{row.name}</b><span>{row.times.join(' / ')}</span>
        <small>有效 {row.valid} / {row.size}　·　{!row.same?'结果有差异':i===3?'只核过前半段':'全部一致'}</small></div>)}</div>
    <Pick label="哪一组能证明提速" value={id} change={set} options={[[1,'甲'],[2,'乙'],[3,'丙']]}/>
    <p>每秒有效条数 = 有效条数 × 1000 ÷ 耗时中间值（毫秒）。</p>
    <NumberBox label="新方案每秒有效条数" value={rate} change={count}/>
  </LabTask>;
}
