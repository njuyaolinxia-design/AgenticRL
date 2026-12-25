import React, {useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {Icon, Intro, pad} from '../academy/common';
import {Options, slider} from '../academy/StudyTools';
import {recordEvidence} from '../academy/learning';
import {useLearning} from '../academy/useLearning';
import BoatTerminal from '../academy/BoatTerminal';
import '../academy/Foundations.css';

const chapters=[
  {id:'python',name:'读 Python',title:'跟着一条测试请求走三步',to:'/systems/1/#code',label:'系统 01 · 读完整脚本'},
  {id:'math',name:'算概率比',title:'得分高了，下次更可能选它吗？',to:'/docs/advanced/objectives/',label:'工程 07 · 四种训练目标'},
  {id:'memory',name:'算硬件账',title:'给五个数分块，最后一块怎么读？',to:'/docs/advanced/hardware/',label:'工程 01 · GPU 上的加法'},
];

function Python(){
  const script=useBaseUrl('/labs/system01.py');
  const [step,setStep]=useState(0);
  const [receipt,setReceipt]=useState('A-1');
  const blocked=receipt!=='A-1'&&step===2;
  const used=blocked?1:step;
  const records=[
    ['模型请求测试','A-1',3,'pending.add(call)'],
    ['工具返回报错',receipt,4,blocked?'raise ValueError':'pending.remove(call)'],
    ['模型提交修改','无',2,'response_mask.extend([1, 1])'],
  ];
  const mask=[[1,1,1],[0,0,0,0],[1,1]].slice(0,used).flat();
  const note=blocked?'B-1 没有对应的请求。程序在写入工具消息之前停下，仍在等 A-1。换回 A-1 再试。':[
    '还没有处理消息。先猜一猜，请求发出去后，程序在等谁？',
    '把 A-1 记入待回信集合 pending。模型写了三个词元，依次标 1。',
    '编号匹配，移除 A-1。工具返回的四个词元留在上下文里，依次标 0。',
    '模型读完报错，用两个词元提交修改，再添两个 1。换成 B-1，从头找出哪一步会停。',
  ][step];
  return <>
    <p>编程助手请工具测试一个加法函数。每条消息占一行，记下谁发的、请求编号和文字长度。模型把文字切成小段，每一小段叫一个词元。下面用假设的词元数来练习。</p>
    <p>Python 用 <code>for</code> 循环逐行处理记录。<code>pending</code> 是正在等回信的编号集合。<code>add</code> 放入编号，<code>remove</code> 取走编号。编号对不上，程序就报错停下。</p>
    <div className="fnd-exercise">
      <h3>改变回信编号，逐行模拟</h3>
      <Options label="工具回信编号" value={receipt}
        values={['A-1','B-1'].map(id=>[id,'回信 '+id])}
        set={id=>{setReceipt(id);setStep(0);}}/>
      <ol className="fnd-events">
        {records.map(([name,id,len],i)=>
          <li key={name} data-state={step===i+1?blocked?'error':'current':step>i+1?'done':'waiting'}>
            <span>{i+1}</span><b>{name}</b><span>{id}</span><span>{len} 词元</span>
          </li>)}
      </ol>
      <div aria-live="polite" className="fnd-output">
        <strong>{blocked?'编号不匹配':step?'第 '+step+' 行':'尚未开始'}</strong>
        {step>0&&<code>{records[step-1][3]}</code>}
        <div>待回信　<b>{used===1?'A-1':'空'}</b></div>
        <div className="fnd-bits">掩码　{mask.length?mask.map((bit,i)=>
          <span data-bit={bit} key={i}>{bit}</span>):'空'}</div>
        <p>{note}</p>
      </div>
      <div className="fnd-actions">
        <button type="button" className="arl-btn" disabled={blocked||step===3}
          onClick={()=>setStep(step+1)}>{blocked?'已停在第 2 行':step===3?'三行处理完毕':'执行第 '+(step+1)+' 行'}</button>
        <button type="button" className="arl-link" onClick={()=>setStep(0)}><Icon name="refresh" size={17}/>回到开头</button>
      </div>
    </div>
    <p>掩码是一串跟词元对齐的记号。<code>extend</code> 把一串新记号接到末尾。数所有格子能算出回答序列的长度，只数 1 能算出有多少位置是模型自己选的。</p>
    <details className="fnd-more">
      <summary>第一次用终端，怎样运行脚本？</summary>
      <ol>
        <li><a download="system01.py" href={script}>下载 system01.py</a>，记住放在哪个文件夹。脚本只用 Python 3.10 及以上版本的标准库。</li>
        <li>终端是用文字给电脑发指令的窗口。在 Mac 的「终端」输入 <code>cd</code> 和一个空格，把文件夹拖进去，按回车。Windows 可在该文件夹地址栏输入 <code>cmd</code>，按回车。</li>
        <li>输入 <code>python3 --version</code> 查看版本，接着运行 <code>python3 system01.py</code>。在 Windows 把两处 <code>python3</code> 换成 <code>py</code>。</li>
        <li>看到长度 9、动作位置 5 就对上了。找不到文件时，先查当前目录和文件名。若提示找不到命令，可以先用上面的模拟练习。</li>
      </ol>
    </details>
  </>;
}

function MathLab(){
  const [now,setNow]=useState(24);
  const ratio=now/20, clipped=Math.min(1.2,ratio);
  return <>
    <p>同一道题，某份回答得了 1 分，组平均 0.5 分。只做减法，它的优势就是 +0.5。这个正号表示鼓励这次选择。究竟要把概率调高多少，还取决于训练算法和学习率。</p>
    <p>固定题目和前文，单看模型选出的一个词元。旧策略选它的概率是 20%，新策略是 24%。新旧概率比是 24 ÷ 20 ＝ 1.2，也就是现在的概率是原来的 1.2 倍。</p>
    <div className="fnd-exercise">
      <h3>把新概率调到 30%，哪条还在变？</h3>
      <p>PPO 是一种更新策略的方法。这里用虚线标出裁剪上界 1.2。优势为正时，先取实际比值和 1.2 中较小的数，再乘优势。</p>
      {slider('新策略选中它的概率',now,setNow,10,40,'%')}
      <div aria-live="polite" className="fnd-ratios">
        {[['实际概率比',ratio],['计入这一项的比值',clipped]].map(([label,value])=>
          <div key={label}><span>{label} <strong>{value.toFixed(2)}</strong></span>
            <div aria-hidden="true"><i style={{width:value*50+'%'}}/></div>
          </div>)}
      </div>
      <div className="fnd-output">
        <strong>本项收益　{clipped.toFixed(2)} × 0.5 ＝ {Number((clipped*0.5).toFixed(3))}</strong>
        <p>{now>24?'实际概率已经超过 24%，这项收益仍停在 0.6。裁剪限制的是这一项带来的收益。':
          now===24?'恰好碰到上界。把概率再提高一点，观察上下两条。':'新旧比仍低于上界。优势为正时，实际比值降低，这项收益也跟着降低。'}</p>
      </div>
    </div>
    <p>这是 PPO 目标里一个位置的演算。实际训练要汇总很多位置，其他项仍可能让概率继续改变。遇到负优势，还要改看下界。想知道优势从哪来，可以回到<Link to="/systems/2/#case">四份补丁的分数表</Link>。</p>
  </>;
}

function Memory(){
  const [n,setN]=useState(5);
  const last=Math.floor((n-1)/4)*4;
  return <>
    <p>数组像排好队的一列数字。位置编号叫下标，从 0 开始。程序每次处理四个位置，五个数要分两块。第一个块负责 0 到 3，第二块排到了 4、5、6、7，只有下标 4 真有数据。</p>
    <div className="fnd-exercise">
      <h3>多放一个数，哪些位置可以读写？</h3>
      {slider('数组长度 n',n,setN,5,12,' 个')}
      <div className="fnd-blocks" aria-label="按下标分块">
        {Array.from({length:last/4+1},(_,block)=><div key={block}>
          <b>第 {block+1} 块</b>
          {[0,1,2,3].map(v=>{
            const i=block*4+v;
            return <span key={i} data-valid={i<n}>{i}<small>{i<n?'读写':'跳过'}</small></span>;
          })}
        </div>)}
      </div>
      <div className="fnd-output" aria-live="polite">
        <strong>最后一块有 {n-last} 个位置可以读写</strong>
        <p>在这段程序里，<code>i &lt; n</code> 表示下标小于数组长度。{n===last+4?'最后一块刚好填满。':'从下标 '+n+' 开始越界，必须跳过。'}Triton 代码用一组这样的判断来保护整块读写。</p>
      </div>
    </div>
    <h3>同样多的计算，要搬多少数据？</h3>
    <p>算一次加法，要读两个数、写一个数。若每个数用 4 字节，这一趟就要搬 12 字节。平均每搬一个字节能做几次浮点运算，叫算术强度。重复利用读进来的数据，可以提高这个数。</p>
    <p>换一个算术强度为 64 次每字节的任务。带宽是 1,600 GB/s，每秒最多搬 1,600 个十亿字节。乘 64 得 102,400 个十亿次运算。每 1,000 个十亿是一个万亿，换成 TFLOP/s 要除以 1,000。</p>
    <div className="fnd-output"><strong>64 × 1,600 ÷ 1,000 ＝ 102.4 TFLOP/s</strong>
      <p>这是单看带宽算出的上限。芯片本身的计算速度也有限，还要取两者中较低的一个。</p>
    </div>
  </>;
}

// Each set uses different data from the worked examples. A correct answer
// must account for the whole case, including the boundary condition.
function exercise(id,i){
  if(id==='python'){
    const a=[4,2,5,6,3][i],b=[4,6,3,5,2][i],c=[3,4,2,3,5][i];
    return {
      prompt:'模型用 '+a+' 个词元发出 A-1 请求，工具返回 '+b+' 个词元，却标着 B-1。程序在编号不匹配时立即停下。核实它确属 A-1，修正编号后从头再跑，最后模型又写了 '+c+' 个词元。',
      fields:[['第一次停下时已写入几个词元？',a,'出错这一行还没有写入。'],['修正后回答序列有多长？',a+b+c,'修正后，工具报错的文字也保留。'],['修正后有几个位置标 1？',a+c,'找出模型自己写的两段。']],
      reason:'第一次只读入了请求。修正后，掩码共有 '+(a+b+c)+' 格，其中 '+a+' ＋ '+c+' ＝ '+(a+c)+' 格标 1。',
    };
  }
  if(id==='math'){
    const [before,now]=[[25,35],[40,32],[30,33],[10,18],[50,45]][i];
    const ratio=now/before, score=Math.min(1.2,ratio)*0.5;
    return {
      prompt:'对于同一个词元，旧模型选它的概率是 '+before+'%，新模型是 '+now+'%。优势为 +0.5，裁剪上界是 1.2。先算新概率是旧概率的几倍，再算裁剪后的收益。请填小数。',
      fields:[['实际的新旧概率比是多少？',ratio,'先用新概率除以旧概率。'],['裁剪后的本项收益是多少？',score,'正优势时，取比值与上界中较小的数，再乘优势。']],
      reason:now+' ÷ '+before+' ＝ '+ratio+'。计入的比值是 '+Math.min(1.2,ratio)+'，乘 0.5 得 '+score+'。',
    };
  }
  const [n,bw,intensity]=[[11,1000,80],[16,2000,64],[13,1600,40],[10,800,50],[19,1200,64]][i];
  const count=(n-1)%4+1, limit=bw*intensity/1000;
  return {
    prompt:'一列有 '+n+' 个数，每块处理四个位置。另一个任务每搬一字节做 '+intensity+' 次浮点运算，带宽为 '+bw+' GB/s。',
    fields:[['最后一块能读写几个位置？',count,'去掉前面填满的块。若整除，最后一块也填满。'],['带宽上限是多少 TFLOP/s？',limit,'把次数乘带宽，再从十亿次换算成万亿次。']],
    reason:'最后一块从 '+(n-count)+' 到 '+(n-1)+'。另一项的带宽上限为 '+intensity+' × '+bw+' ÷ 1,000 ＝ '+limit+' TFLOP/s。',
  };
}

function Check({id,done,temporary}){
  const [i,change]=useState(0);
  const [values,setValues]=useState([]);
  const [checked,setChecked]=useState(false);
  const {prompt,fields,reason}=exercise(id,i);
  const mistakes=fields.map(([,answer],j)=>{
    const v=(values[j]||'').normalize('NFKC').trim();
    return !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)||Number(v)!==answer;
  });
  const solved=checked&&!mistakes.some(Boolean);
  function submit(e){
    e.preventDefault();
    setChecked(true);
    if(!mistakes.some(Boolean))recordEvidence(id);
  }
  return <form className="fnd-check" data-skill={id} onSubmit={submit}>
    <div className="fnd-actions">
      <h3>换一组数据，自己算</h3>
      <button className="arl-link" type="button" onClick={()=>{change((i+1)%5);setValues([]);setChecked(false);}}>
        <Icon name="refresh" size={16}/>换题
      </button>
    </div>
    <p>{prompt}</p>
    <div className="fnd-fields">
      {fields.map(([label,,hint],j)=><label key={label}>
        <span>{label}</span>
        <input inputMode="decimal" autoComplete="off" maxLength={12} value={values[j]||''}
          aria-invalid={checked&&mistakes[j]} placeholder="填数字" readOnly={solved}
          onChange={e=>{const copy=[...values];copy[j]=e.target.value;setValues(copy);setChecked(false);}}/>
        {checked&&mistakes[j]&&<small>{hint}</small>}
      </label>)}
    </div>
    <div role="status">
      {solved?<p><strong>答对了。</strong>{reason}</p>:checked&&<p>还差 {mistakes.filter(Boolean).length} 项，请对照提示再算一次。</p>}
    </div>
    <div className="fnd-actions">
      {!solved&&<button className="arl-btn" type="submit">核对答案</button>}
      <Link to="/progress/" className="arl-link">{done?(temporary?'本次会话已通过':'已记入修炼手记'):'通过后记入修炼手记'} <Icon name="arrow" size={16}/></Link>
    </div>
  </form>;
}

const lessons=[Python,MathLab,Memory];
export default function Foundations(){
  const links=useBrokenLinks();
  links.collectAnchor('terminal');
  chapters.forEach(({id})=>links.collectAnchor(id));
  const {evidence,temporary}=useLearning();
  const count=chapters.filter(({id})=>evidence[id]).length;
  return <Layout title="工程预备课" description="在手机上练习用终端运行小船训练脚本，读懂第一份 JSON 日志，再动手学 Python、概率比和硬件带宽。">
    <main className="fnd-page">
      <Intro title="工程预备课" eyebrow="从划船到写程序">第一次运行程序？先在手机上预演一次。再从读代码、算概率、看硬件三节中任选一节，完成独立练习，记入修炼手记。</Intro>
      <div className="arl-wrap study-shell">
        <nav className="study-nav" aria-label="预备课目录">
          <strong>独立练习　{count} / 3</strong>
          <ol>
            <li><a href="#terminal"><span>00</span>启动小船</a></li>
            {chapters.map(({id,name},i)=><li key={id}><a href={'#'+id}><span>{evidence[id]?<><Icon name="check" size={17}/><span className="sr-only">已通过</span></>:pad(i+1)}</span>{name}</a></li>)}
          </ol>
          <Link to="/progress/" className="arl-link"><Icon name="book" size={17}/>修炼手记</Link>
        </nav>
        <div>
          <BoatTerminal/>
          {chapters.map(({id,name,title,to,label},i)=>{
            const Lesson=lessons[i];
            return <section id={id} key={id} className="fnd-section">
              <div className="arl-kicker">{pad(i+1)} · {name}{evidence[id]&&' · 已通过'}</div>
              <h2>{title}</h2>
              <Lesson/>
              <Check id={id} done={evidence[id]} temporary={temporary}/>
              <div className="fnd-actions"><Link className="arl-link" to={to}>{label}<Icon name="arrow" size={17}/></Link>
                {i<2?<a className="arl-link" href={'#'+chapters[i+1].id}>下一节 · {chapters[i+1].name}</a>:<Link to="/infra/">工程进阶目录</Link>}
              </div>
            </section>;
          })}
        </div>
      </div>
    </main>
  </Layout>;
}
