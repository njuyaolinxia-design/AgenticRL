import brand from '../../../brand.cjs';
import React,{useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Icon} from '../common';
import {guidanceLabels} from './route';
import {recordEvidence} from '../learning';
import {checkReport,reference,pct} from './training';
import {revision,sourceURL,trail} from './sourceTrail';
import {runs,compare} from './bench';

function reportText(plan){
  const lines=['# '+brand.siteName+' · verl 加法助手实验报告','',
    '本报告记录网页走读、教学故障、模拟计时和单参数策略训练。没有采集 GPU 数据。','',
    '## 源码证据 · '+revision,...trail.map(s=>'- ['+s.label+' · '+s.fn+' 第 '+s.target+' 行]('+sourceURL(s.file,s.target)+')'),
    '','## 故障复盘','第一步收到 16 行，只有 15 个不同的调用编号。A:2:0:1 重复，B:2:0:1 缺失。核对执行端档案，按原编号取回 B 的回信，恢复到 16 个不同编号。两个工具都返回 68，A 最终答对，B 报 69，按最终答案给 1、0 分。',
    '','## 性能对照 · 以下是模拟计时','每轮仅统计第 2 至 5 步。每步 8 题，每题 2 份，共 64 次尝试。原设置生成环节占 6/10 秒。按提速至少 10%、正确数不下降判断。','',
    '| 设置 | 词元上限 | 三次秒数 | 次/秒 | 答对 | 结论 |','|---|---:|---|---:|---:|---|',
    ...runs.map(r=>'| '+[r.label,r.budget,r.times.join(' / '),r.rate.toFixed(2),r.correct+'/64',r.id==='base'?'基线':compare(r).keep?'保留':'回滚'].join(' | ')+' |'),
    '','## 浏览器训练 · 固定种子','按最终答案给分，每题两份，保存第 3 步后从第 4 步续跑。与连续运行的最终参数一致。','',
    '| 步数 | 当步答对 | 有差异的组 | 照抄概率 |','|---|---:|---:|---:|',...reference.history.map(s=>'| '+[s.step,s.correct+'/16',s.signal_groups+'/8',pct(s.after)].join(' | ')+' |'),
    '','留出集从 9/16 到 15/16。模型学会更常采纳工具结果。仅为固定小样本，不代表独立算术能力。','',
    '## 本机进度',...plan.rows.map(s=>'- '+s.label+' · 共提交 '+s.record.attempts+' 次，最近一次'+(s.retry?'需要订正':'通过')+
      (s.advice?' · '+guidanceLabels[s.advice.hint]+(s.advice.solo?' · 曾独立通过':''):'')+(s.advice?.issue?' · '+s.advice.issue:'')),
    plan.handoff?'- 独立交付 · '+(plan.handoff.last?plan.handoff.proof:'待订正 · '+plan.handoff.message):'- 尚未提交独立交付工单。',
    plan.cpu?'- 导入的 CPU 报告与预期数字一致，未验证文件来源。':'- 尚未在网页核对 CPU 报告。','',
    '## 下一轮真实实验 · 待填写','- 设备、软件版本、模型、题集与镜像摘要','- 加法工具实际调用证据、失败数与正确数','- 至少三轮基线与三轮改动的第 2 至 5 步时间、吞吐和波动','- 检查点重载结果、改动取舍及回滚方法','',
    '[双卡步骤]('+brand.website+'docs/advanced/capstone/)'];
  return lines.join('\n')+'\n';
}

function CpuImport({cpu}){
  const [message,set]=useState(null);
  async function verify(e){
    const file=e.target.files?.[0];
    if(!file)return;
    e.target.value='';
    if(file.size>256*1024){set('文件超过 256 KB，请选择小型 report.json，日志文件无需导入。');return;}
    try{
      const error=checkReport(JSON.parse(await file.text()));
      set(error);
      if(!error)recordEvidence('paircpu');
    }catch{set('无法读取 JSON。请确认选中的是训练完成后生成的 report.json。');}
  }
  return <div className="vp-import">
    <label>对照本地结果
      <input type="file" accept=".json,application/json" onChange={verify}/>
    </label>
    <small>只在浏览器里核对数字，不上传文件。手记仅保留核对成功的标记。</small>
    {message!==null&&<p role="status" data-rejected={!!message}>
      {message||'6 步更新、96 次尝试、回信修复和 16 道留出题的结果均与默认实验一致，已记入手记。'}</p>}
    {cpu&&message!==''&&<p>此前已有一份 CPU 报告核对通过。</p>}
  </div>;
}
export default function Delivery({plan}){
  const labs=useBaseUrl('/labs/');
  return <section className="vp-delivery" id="delivery">
    <div className="vp-row"><h2>把实验带回自己的电脑</h2>
      <a className="arl-btn" href={labs+'verl-pairs.zip'} download="verl-pairs.zip">下载项目包 · ZIP <Icon name="arrow" size={16}/></a>
    </div>
    <p>手机上可以做完四步练习。用电脑解压项目包，打开终端，进入解压出来的 <code>pairs</code> 文件夹。第一次只跑 CPU 版即可。</p>
    {plan.complete?<div className="vp-award">
      <div><b>四步验收已通过</b><p>报告包含源码位置、修复依据、模拟计时、六步更新和真机记录表。{plan.next?'还有重练时遇到的错题，请到手记订正。':''}</p></div>
      <a className="arl-link vp-report" download="verl-pairs-report.md" href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(reportText(plan))}>下载实验报告 <Icon name="arrow" size={16}/></a>
    </div>:<p className="vp-hint">已通过 {plan.done} / 4 步。完成四步验收后可下载实验报告。电脑练习随时可以开始。</p>}
    <div className="vp-routes">
      <div>
        <div className="arl-kicker">普通电脑 · Python 3.10+</div>
        <h3>训练一个参数，核对六次更新</h3>
        <p>只用 Python 标准库。也可单独下载 <a href={labs+'verl_project.py'} download="verl_project.py">verl_project.py</a>。在脚本所在目录运行以下命令，Windows 可把 python3 换成 py。</p>
        <pre><code>python3 verl_project.py --out ./pairs-cpu</code></pre>
        <p>打开新目录里的 <code>report.md</code>，找到 50.00% → 80.44%。再去 <code>events.jsonl</code> 搜索 <code>B:2:0:1</code>，查回信在哪一步被取回。</p>
        <details><summary>复现一次中断和恢复</summary>
          <pre><code>{'python3 verl_project.py --out ./half --stop-after 3\npython3 verl_project.py --out ./continued --resume ./half/checkpoint.json'}</code></pre>
          <p>请用新目录。比较两次完整报告中各步的照抄概率。实际计时可以不同，六步更新应相同。</p>
        </details>
        <CpuImport cpu={plan.cpu}/>
      </div>
      <div>
        <div className="arl-kicker">固定版 verl · Linux 双卡</div>
        <h3>把同一道题交给语言模型</h3>
        <p>从 <code>pairs</code> 的父目录开始。先检查启动参数和真实的评分函数。这几条命令会下载源码，不会启动 GPU。</p>
        <pre><code>{'LAB="$PWD/pairs"\ngit clone --filter=blob:none https://github.com/verl-project/verl.git verl-pairs\ncd verl-pairs\ngit checkout --detach '+revision+'\nbash "$LAB/run_pairs.sh" check'}</code></pre>
        <p>看到 <code>variant argv OK</code> 后，按下方双卡教程准备模型、依赖、数据与工具环境。实际训练会使用显卡、磁盘和网络。</p>
        <Link className="arl-link" to="/docs/advanced/capstone/">双卡搭建、采集与验收 <Icon name="arrow" size={16}/></Link>
        <details><summary>环境就绪后怎样比较？</summary>
          <pre><code>{'bash "$LAB/run_pairs.sh" baseline\nbash "$LAB/run_pairs.sh" profile\nbash "$LAB/run_pairs.sh" variant'}</code></pre>
          <p>先核验工具调用，再读每轮的审计结果。采集轮不进对照，另外两种设置各跑至少三次。检查点文件齐全后另做重载实验。本站尚未实测双卡收益。</p>
        </details>
      </div>
    </div>
  </section>;
}
