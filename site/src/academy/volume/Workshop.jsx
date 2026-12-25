import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Icon} from '../common';
import {recordEvidence} from '../learning.js';
import {inspectReport} from './model.js';
import {boatPath} from './route.js';
import './Workshop.css';

// Collected with Python 3.14.5 on an Intel Mac using the unchanged boat.py,
// seed 42. Keep raw times so the preview uses the same validator as an import.
const sample={
  schema:'wendao.boat.v1',seed:42,steps:8,batch:16,version:8,accepted:128,
  eval_size:256,before:136,after:220,
  faults:{duplicate:'B03-01',missing:'B03-02',stale:'B03-03'},
  repaired:true,resume_equal:true,exercise_passed:false,
  benchmark:{
    count:128,same_result:true,repeats:30,
    baseline_ms:[1.4489365333333335,1.5094191,1.4939716333333335],
    optimized_ms:[0.5961450333333332,0.6046687,0.8282457666666667],
  },
};
const format=(n,digits)=>n<10**(-digits)||n>=1e9?n.toExponential(2):
  n.toLocaleString('zh-CN',{maximumFractionDigits:digits});

function Timing({title,times,median,rate}){
  return <div className="bw-time">
    <h4>{title}</h4>
    <span>三次耗时（毫秒）</span>
    <div>{times.map((n,i)=><span key={i}>{format(n,3)}</span>)}</div>
    <span>中位耗时　<b>{format(median,3)}</b> 毫秒</span>
    <strong>{format(rate,0)} 条 / 秒</strong>
  </div>;
}

function Report({result}){
  const {report:r,score:s,source}=result;
  const b=r.benchmark;
  const demo=source==='sample';
  return <div className="bw-report" data-source={source}>
    <h3>{demo?'参考报告 · 仅预览':s.code?'独立补代码 · 报告通过':'运行小船 · 报告通过'}</h3>
    <p>{demo?'这是在一台 Intel Mac 上用 Python 3.14.5 跑出的结果。预览不记成绩。':'报告字段与参考条件相符。网页只核对文件里的结果，无法验证代码由谁编写。'}</p>
    <dl>
      <div><dt>模型有进步吗？</dt><dd>同样的 {r.eval_size} 趟试航，训练前选对 <b>{r.before}</b> 趟，训练后选对 <b>{r.after}</b> 趟。只检验了礁石和开阔水面。</dd></div>
      <div><dt>异常修好了吗？</dt><dd>第 3 批去掉重复的 {r.faults.duplicate}，补回缺失的 {r.faults.missing} 和版本过期的 {r.faults.stale}。共接纳 <b>{r.accepted} 条</b>。</dd></div>
      <div><dt>恢复后还一样吗？</dt><dd>从第 4 批存档继续，最终到 <b>v{r.version}</b>。对照从头跑到尾的结果，参数和回执都一致。</dd></div>
    </dl>
    <h3>合并判分请求，真的更快吗？</h3>
    <p>两组都处理同样的 {b.count} 条记录，结果逐条相同。把三次耗时从小到大排，取中间那次。每秒处理条数 = 128 × 1000 ÷ 中位毫秒数。</p>
    <div className="bw-times">
      <Timing title="每次发 1 条" times={b.baseline_ms} median={s.first} rate={s.before}/>
      <Timing title="每次发 16 条" times={b.optimized_ms} median={s.last} rate={s.after}/>
    </div>
    <p className="bw-reading"><b>合并后吞吐是原来的 {format(s.ratio,2)} 倍。</b>{s.ratio>1.01?'减少了重复打包和拆包的次数。按项目说明第 5 节试试每包 8 条，保持其他条件相同，再测一次。':
      s.ratio<0.99?'这次合并更慢。先保留逐条方案，检查每次耗时波动，换个空闲时段复测。':'两组很接近。先重复实验，看看差距是否超过同一方案自身的波动。'}</p>
    <p className="bw-note">计时只覆盖本机 CPU 上的 JSON 编解码和判分。{b.repeats===30?'预热后每次重复 30 轮，取每 128 条的平均耗时。':''}其中没有网络传输、模型推理或训练更新，不能据此推算整套系统或 GPU 的加速比。</p>
    <Link className="arl-link" to={boatPath('peak')}>回问道峰练习公平测速 <Icon name="arrow" size={16}/></Link>
  </div>;
}

function Instructions(){
  return <details className="bw-steps">
    <summary>从查故障到独立搭建，分四步完成</summary>
    <ol>
      <li><b>查日志。</b>打开 <code>run/events.jsonl</code>。第 3 批应当收到 16 个不同编号，版本都为 v2。先自己找出重复、缺失、过期的回信，再运行
        <code className="bw-command">python3 boat.py --inspect run/events.jsonl</code>
      </li>
      <li><b>从中断处继续。</b>取出第四批的存档，换一个新目录运行。第一条更新应该从第 5 批开始。
        <code className="bw-command">python3 boat.py --resume run/checkpoint.json --out continued</code>
      </li>
      <li><b>自己写三条规则。</b>用文本编辑器打开 <code>practice.py</code>。按注释补上奖励、版本检查、更新贡献三个函数。每改一处都保存，再执行
        <code className="bw-command">python3 practice.py</code>
        11 个小测试全过后，程序会用你的函数训练。导入 <code>practice-run/report.json</code>，核对自己的结果。
      </li>
      <li><b>独立接好一批训练。</b>打开 <code>assemble.py</code>，只写 <code>one_step</code>。拿上一版参数选路，判分后调用交付函数，核对收到的回信，最后交出新参数和本批的合格记录。先试着自己写，再按需查看提示。
        <code className="bw-command">python3 assemble.py</code>
        卡住时加 <code>--hint 1</code>，还有第 2、3 级提示。自测会故意丢信、混入旧版，还会检查原件找不到或内容冲突时能否停下。此项只在本机验收，不生成报告。
      </li>
    </ol>
    <p>目录已存在？在原命令末尾追加 <code>--out run2</code> 等新目录名，改从新目录取报告。Windows 用户把 <code>python3</code> 换成 <code>py</code>。</p>
  </details>;
}

export default function Workshop({plan}){
  const zip=useBaseUrl('/labs/boat.zip');
  const reader=useRef(null);
  const detail=useRef(null);
  const [result,show]=useState(null);
  useEffect(()=>()=>reader.current?.abort(),[]);
  useEffect(()=>{
    if(result?.score)detail.current?.scrollIntoView({block:'start'});
  },[result]);
  function inspect(report,source){
    const score=inspectReport(report);
    if(score.error){show({error:score.error});return;}
    if(source==='local'){
      recordEvidence('boatcpu');
      if(score.code)recordEvidence('boatcode');
    }
    show({score,report,source});
  }
  function load(e){
    const file=e.target.files?.[0];
    if(!file)return;
    e.target.value='';
    reader.current?.abort();
    if(file.size>32768||!file.name.toLowerCase().endsWith('.json')){
      show({error:'请选择不超过 32 KB 的 report.json。日志和存档请留在原目录。'});return;
    }
    show({loading:true});
    const task=new FileReader();
    reader.current=task;
    task.onerror=()=>show({error:'没能读到文件，请在本机重新选择 report.json。'});
    task.onload=()=>{
      let report;
      try{report=JSON.parse(task.result);}catch{
        show({error:'文件不是完整的 JSON。请从运行目录中重新选择 report.json。'});return;
      }
      inspect(report,'local');
    };
    task.readAsText(file);
  }
  return <section className="bw-panel" id="workshop" aria-labelledby="bw-title">
    <div className="arl-kicker">第一卷 · 电脑实操</div>
    <h2 id="bw-title">亲手训练一艘会选路的小船</h2>
    <p>用普通电脑的 CPU 学两个数字，分别控制遇到礁石和开阔水面时绕行的概率。跑完 8 批，检查小船有没有进步。手机上可以先读一份实测报告。</p>
    <div className="bw-actions">
      <a className="arl-btn" href={zip} download="boat.zip">下载小船项目</a>
      <button className="arl-link bw-preview" type="button" onClick={()=>{reader.current?.abort();inspect(sample,'sample');}}>预览实测报告 <Icon name="arrow" size={16}/></button>
    </div>
    <p>解压后在含有 <code>boat.py</code> 的文件夹打开终端。用 Python 3.10 或更高版本，运行 <code>python3 boat.py</code>，Windows 可用 <code>py boat.py</code>。<Link to="/foundations/#terminal">第一次用终端？跟着练一次</Link></p>
    <Instructions/>
    <div className="bw-import">
      <h3>导入报告，核对结果</h3>
      <p>选择 <code>run/report.json</code> 或自己补完代码后的报告。文件只在本页读取，手记只保留通过标记。</p>
      <div className="bw-actions">
        <label className="bw-picker arl-btn">{result?'重新选择报告':'选择 report.json'}
          <input type="file" accept=".json,application/json" onChange={load}/>
        </label>
        <Link to="/progress/#boat" className="arl-link">修炼手记 <Icon name="arrow" size={16}/></Link>
      </div>
      <div className="bw-status" role="status">
        <span>运行小船 · {plan.cpu?'已通过':'待验证'}</span>
        <span>独立补代码 · {plan.code?'已通过':'待验证'}</span>
        {result?.loading&&<small>正在读取报告…</small>}
        {result?.error&&<b className="bw-error">{result.error}</b>}
        {result?.score&&<span className="sr-only">{result.source==='sample'?'参考报告已展开，预览不计分':'报告通过，实测结果已展开'}</span>}
      </div>
      {result?.score&&<div ref={detail} className="bw-detail"><Report result={result}/></div>}
    </div>
    <Link className="arl-link" to="/projects/verl/">下一步 · 用 verl 的加法助手练工程排障 <Icon name="arrow" size={16}/></Link>
  </section>;
}
