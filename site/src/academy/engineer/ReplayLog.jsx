import React,{useState,useRef} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {rescore} from './replayLog.js';

export default function ReplayLog(){
  const labs=useBaseUrl('/labs/');
  const [state,set]=useState({});
  const version=useRef(0);
  async function read(file){
    const current=++version.current;
    set({busy:true});
    try{
      if(file&&file.size>256*1024)throw Error('请选择小于 256 KB 的加法助手日志。');
      const data=file||await fetch(labs+'pairs-events.jsonl');
      if(!file&&!data.ok)throw Error('示例暂时无法读取，请检查网络后再试。');
      const result=rescore(await data.text());
      if(current===version.current)set({result,source:file?'本机日志':'示例日志'});
    }catch(error){
      if(current===version.current)set({error:error.message});
    }
  }
  return <details className="eng-block eng-replay">
    <summary>选做 · 复判加法助手的 96 份真实 CPU 答卷</summary>
    <p>只把每份答卷开头的 <code>####</code> 和空格遮住，数字一个也不动。猜猜严格规则还能认出几份？这里统计六步训练答卷，和评估用的 16 道留出题分开计算。</p>
    <button className="eng-action" type="button" data-op="sample" onClick={()=>read()}>复判示例日志</button>
    <label className="eng-input">或选取自己连续运行六步的 events.jsonl
      <input type="file" accept=".jsonl" onChange={e=>{const file=e.target.files[0];e.target.value='';if(file)read(file);}}/>
    </label>
    <div role="status">
      {state.busy&&'正在核对编号…'}
      {state.error&&<p className="eng-note" data-error="true">{state.error}</p>}
      {state.result&&<div className="eng-note" data-rescored="true"><b>{state.source} · 共 96 份训练答卷</b>
        <p>原样严格判对 {state.result.original} 份。遮住标记后，严格判对 {state.result.hidden} 份，宽松判对 {state.result.flexible} 份。</p>
        <p>数值相同，严格规则却找不到答案了。这里每份只写一个数字。若有解释或次数，宽松规则也可能误奖。</p>
      </div>}
    </div>
    <p className="eng-muted">在浏览器里按步号与请求号配对，只读不上传。网页只支持完整的加法助手练习日志。复判不另计分。</p>
    <p>电脑复现时，把 <a download="rescore.py" href={labs+'rescore.py'}>复判脚本 rescore.py</a> 放进<Link to="/projects/verl/#delivery">加法助手项目包</Link>解压出的 pairs 文件夹。用 Python 3.10 或更新版本运行，已有日志可跳过第一行。</p>
    <pre className="eng-code">{'python3 verl_project.py --out pairs-cpu\npython3 rescore.py pairs-cpu/events.jsonl'}</pre>
    <p className="eng-muted">如果分两次运行，依次传入两份日志。已有固定版本源码，可以加上 <code>--verl ../verl-pairs</code> 对照原评分函数。</p>
  </details>;
}
