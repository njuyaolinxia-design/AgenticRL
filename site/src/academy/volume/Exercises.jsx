import Ferry from './Steer';
import StudyResult from '../StudyResult';
import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon} from '../common';
import {recordAttempt} from '../learning';
import {boatPath,activities} from './route';
import {incident,gradeIncident} from './model';
import {Pick,NumberBox} from './LabTask';
import {Mill,Kiln,Gate,Lake,Bamboo,Tower,Peak} from './Tasks';

const ordinals=[1,2,3,4];

function Check({children='提交判断',ready,judge}){
  return <button type="button" className="arl-btn vo-check" disabled={!ready} onClick={judge}>{children} <Icon name="arrow" size={16}/></button>;
}

function Audit({send,seed}){
  const [x,set]=useState({});
  const t=incident(seed),batch='B0'+t.batch;
  const field=k=>({value:x[k]??'',change:v=>set(prev=>({...prev,[k]:v}))});
  const enough=['bad','issue','fix','resume','plan','throughput','rollback'].every(k=>x[k]!==undefined&&x[k]!=='');
  return <>
    <p>这次每批只有 4 趟。v{t.version} 已完整提交，之后尚未更新。现在停在第 {t.batch} 批，应收 01 到 04，各一份，实际版本必须是 v{t.version}。</p>
    <div className="vo-log"><b>收到的回信</b>{t.records.map((row,i)=>
      <span key={i}>{row.id}　·　v{row.v}</span>)}</div>
    <Pick label="哪一趟没有合格回信" {...field('bad')} options={ordinals.map(n=>[batch+'-0'+n,batch+'-0'+n])}/>
    <Pick label="日志显示什么异常" {...field('issue')} options={[['missing','少一行'],['duplicate','重号占位'],['stale','旧版混入']]}/>
    <p>值班交接说明，重号或丢信能在仓库查到正确原件。若实际用了旧模型，则没有新版原件。</p>
    <Pick label="怎样补齐" {...field('fix')} options={[['lookup','核重并查回原件'],['regenerate','隔离并用指定版本重采'],['rename','改写编号和版本']]}/>
    <NumberBox label="载入快照后从第几批继续" value={x.resume??''} change={v=>field('resume').change(v===''?'':+v)}/>
    <div className="vo-divider"/>
    <p>另用完整 128 条测试判分速度。原方案中位耗时 {t.base} 毫秒。新方案有三份报告，数据均为模拟值。</p>
    <Pick label="选一份能证明等量、等质提速的报告" {...field('plan')} options={t.choices.map(row=>
      [row.type,row.time+' 毫秒 · 有效 '+row.valid+'/'+row.total+' · '+(row.matched?'结果一致':row.total===64?'仅测半批':'结果不同')])}/>
    <NumberBox label="每秒有效条数（四舍五入）" {...field('throughput')}/>
    <Pick label="上线后发现一条回信分数变了" {...field('rollback')} options={[['keep','保留新方案再观察'],['stop','暂停使用，隔离这批并退回原方案']]}/>
    <Check ready={enough} judge={()=>send(...gradeIncident(t,x))}>提交交接单</Check>
  </>;
}

const labs={ferry:Ferry,mill:Mill,kiln:Kiln,gate:Gate,lake:Lake,bamboo:Bamboo,tower:Tower,peak:Peak,audit:Audit};
export default function Exercises({id,continueTo}){
  const [result,set]=useState(),[seed,roll]=useState(0);
  // Pre-render and hydrate the same work order before drawing a fresh one.
  useEffect(()=>{if(id==='audit')roll(Math.floor(Math.random()*10000));},[id]);
  const feedback=useRef(null),form=useRef(null);
  useEffect(()=>{
    if(!result)return;
    feedback.current?.focus({preventScroll:true});
    feedback.current?.scrollIntoView({block:'nearest'});
  },[result]);
  function restart(){
    // Only a fresh run resets the controls. Retrying keeps earlier work,
    // including the first stroke and any answers the learner already entered.
    set();
    if(result.ok)roll(seed+1);
    requestAnimationFrame(()=>{
      const el=form.current;
      if(!el)return;
      const helm=id==='ferry'&&el.querySelector('input[type=range]');
      const target=helm||el;
      target.focus({preventScroll:true});
      if(!helm||result.ok)el.closest('.vo-lab').scrollIntoView({block:'start'});
      el.querySelector('[data-show-on-entry]')?.scrollIntoView({block:'nearest'});
    });
  }
  const Tool=labs[id],audit=id==='audit';
  function send(ok,message,review){
    set({ok,message,review});
    recordAttempt('boat',id,ok,message);
  }
  if(!audit){
    const flow={id,form,feedback,result,restart,continueTo};
    return <Tool key={seed} send={send} flow={flow}/>;
  }
  return <section className="vo-lab" data-lab={id} aria-label="独立验收">
    <h3>写一份训练交接单</h3>
    <fieldset ref={form} tabIndex={-1} disabled={!!result}><Tool key={seed} send={send} seed={seed}/></fieldset>
    <div aria-live="polite">
      {result&&<div className={'vo-feedback'+(result.ok?'':' vo-retry')} role="status" ref={feedback} tabIndex={-1}>
        <b>{result.ok?'已通过':'再检查一下'}</b>
        <p>{result.message}</p><StudyResult item={'voyages.'+id}/>
        {result.review&&<Link to={boatPath(result.review)}>回{activities.find(r=>r.id===result.review)?.place}补练 <Icon name="arrow" size={15}/></Link>}
        {result.ok&&continueTo}
        <button type="button" className="arl-link" onClick={restart}>
          {result.ok?'换一份工单':'修改答案'}</button>
      </div>}
    </div>
  </section>;
}
