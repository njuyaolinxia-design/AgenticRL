import React,{useEffect,useRef} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {Icon,pad} from '../academy/common';
import {useCurriculum} from '../academy/useCurriculum';
import {projectProgress} from '../academy/verlProject/route';
import {engineerProgress} from '../academy/engineer/route';
import {challengeProgress} from '../academy/challenge/route';
import {byId} from '../academy/world/regions';
import {boatPlan} from '../academy/volume/route';
import {guide} from '../academy/volume/guide';
import Exercises from '../academy/volume/Exercises';
import Workshop from '../academy/volume/Workshop';
import '../academy/volume/Volume.css';

function Passage({plan,row}){
  return <section className="vo-route" aria-label="八境随船实验">
    <div className="vo-line">
      <b>随船实验　{plan.done} / 8</b>
      <Link to="/progress/#boat">修炼手记 <Icon name="arrow" size={16}/></Link>
    </div>
    <nav aria-label="切换实验">{plan.rows.slice(0,8).map((item,i)=>
      <Link key={item.id} to={item.path} aria-current={item===row?'step':undefined}>
        <small>{pad(i+1)}　{item.label}</small>
        <b>{item.place}</b>
        {item.record&&<i aria-label={item.record.last?'已通过':'待订正'}>{item.record.last?'成':'练'}</i>}
      </Link>)}</nav>
    <div className="vo-line">
      <span>先练八站，再接一份陌生工单</span>
      <Link aria-current={row.id==='audit'?'step':undefined} to={plan.rows[8].path}>
        {plan.exam?'已通过 · ':''}独立验收 <Icon name="arrow" size={16}/></Link>
    </div>
  </section>;
}

function Reading({row,world}){
  const unit=guide[row.id],region=byId(row.id);
  return <div className="vo-read">
    <div className="arl-kicker">{region.place}　/　{row.label}</div>
    <h2>{unit.title}</h2>
    <p className="vo-goal">{unit.goal}</p>
    <p>{unit.explain}</p>
    <div className="vo-example"><b>看一个例子</b><p>{unit.example}</p></div>
    <details><summary>再试一题，看看能不能独立说清</summary>
      <p>{unit.task}</p><details><summary>对照解法</summary><p>{unit.answer}</p></details>
    </details>
    <details><summary>这和训练 AI 有什么关系？</summary>
      <p>{unit.bridge}</p>{unit.links.map(item=>
        <Link key={item.path} to={item.path}>{item.label} <Icon name="arrow" size={14}/></Link>)}
    </details>
    <Link className="vo-realm" to={'/world/?realm='+region.id}>
      <Icon name="compass" size={24}/>
      <span><b>回{region.place} · 挑战{region.spirit}</b>
        <small>已破 {world.scores[row.id]} / {region.moves.length} 招　·　{world.relics.includes(row.id)?'已得':'可得'}{region.reward}</small></span>
      <Icon name="arrow" size={17}/>
    </Link>
  </div>;
}

function Handoff({saved}){
  const p=projectProgress(saved),e=engineerProgress(saved),c=challengeProgress(saved);
  const levels=[
    [p.path,'读懂真实训练代码','跟着一次加法请求，标出采样、工具调用、判分和更新的位置。交出带源码依据的故障分析。',p.done+' / '+p.rows.length+' 阶段'],
    [e.path,'设计一套可运行的系统','先做显存预算，再选并行和采样方式。写清机器数、版本限制、监控指标和故障恢复顺序。',e.done+' / '+e.rows.length+' 站'],
    [c.path,'独立处理故障工单','关掉提示，用日志定位原因，设计只改一个条件的实验，说明修复、验证和回退步骤。',c.solo+' / '+c.rows.length+' 独立通过'],
    ['/docs/advanced/capstone/','在多卡环境复验','接入工具，跑一次短训练。保留配置和时间线，报告等量、等质下的吞吐变化，并演练中断恢复。','需要 GPU · 自行验收'],
  ];
  return <section id="handoff" className="vo-handoff">
    <div className="arl-kicker">迁移到真实框架　/　verl</div>
    <h2>把小船换成会写代码的助手</h2>
    <p>观察变成任务描述，选路变成生成补丁，过关分数来自测试结果。小船只学两个数字，真实模型的参数要分放在多张显卡上。带上你的实验记录，逐步接手这套系统。</p>
    {levels.map(([path,title,goal,stat],i)=><Link key={path} to={path}>
      <strong>{pad(i+1)}</strong>
      <span><b>{title}</b><small>{goal}</small></span>
      <em>{stat} <Icon name="arrow" size={16}/></em>
    </Link>)}
    <details><summary>怎样证明我可以独立交付？</summary>
      <p>找一位没看过你操作的同学，只交给他代码版本、环境、命令、输入和预期指标。请他复跑训练，在指定批次中断，再用你的说明恢复。</p>
      <p>一起核对三件事。有效样本有没有漏用或重复？重启后的参数与质量是否在事先约定的误差内？优化前后的输入、设备、计时范围是否相同？保留原始日志和不达标时回退的命令。</p>
    </details>
  </section>;
}

export default function Volume(){
  const {saved,world,temporary}=useCurriculum();
  const {search,hash}=useLocation();
  const lesson=useRef(null);
  const browser=useIsBrowser(),links=useBrokenLinks();
  for(const anchor of ['lesson','workshop','handoff'])links.collectAnchor(anchor);
  const requested=new URLSearchParams(browser?search:'').get('realm');
  const plan=boatPlan(saved),row=plan.rows.find(r=>r.id===requested)||plan.rows[0];
  // Consecutive realms keep the same fragment. The router only scrolls
  // when the fragment changes, so a new chapter used to open halfway down.
  useEffect(()=>{
    if(!browser||hash!=='#lesson')return;
    const frame=requestAnimationFrame(()=>{
      lesson.current?.focus({preventScroll:true});
      lesson.current?.scrollIntoView({block:'start'});
    });
    return ()=>cancelAnimationFrame(frame);
  },[browser,row.id,hash]);
  return <Layout title="第一卷 · 山河问道 | 从零搭一套 RL 训练系统"
    description="八境随船实验，从看懂一条记录到独立排障、恢复和测速。用 Python 在普通电脑上训练一艘小船，再迁移到 verl。">
    <main className="arl-wrap vo-book">
      <header className="vo-hero">
        <div className="arl-kicker">第一卷 · 山河问道　/　RL Infra</div>
        <h1>训练一艘会选路的小船</h1>
        <p>小船走对加分，走错扣分。你来搭一套训练系统，让它从得分中学会选路，再练习排障、恢复和提速。</p>
        <div><Link className="arl-btn" to={plan.path}>{plan.complete?(plan.code?'接手 verl':'去电脑实操'):plan.rows.some(r=>r.record)?'继续 · '+(plan.next.place||'独立验收'):'从问津渡开始'} <Icon name="arrow" size={16}/></Link>
          {(!plan.complete||plan.code)&&<Link to="#workshop">电脑实操</Link>}{(!plan.complete||!plan.code)&&<Link to="#handoff">工程实战</Link>}</div>
      </header>
      {temporary&&<p role="status">当前只能临时记录学习进度，关闭页面前请自行留存结果。</p>}
      <Passage plan={plan} row={row}/>
      <section className="vo-lesson" id="lesson" ref={lesson} tabIndex={-1} aria-label={row.title} key={row.id}>
        {row.id==='audit'?<div className="vo-read">
          <div className="arl-kicker">独立验收　/　模拟值班</div>
          <h2>接手一批中断的训练</h2>
          <p>你是今晚唯一的值班工程师。根据工单里的日志，交一份能让下一班接着训练的方案。先处理这次中断，再决定是否采用提速方案。</p>
          <p>本题重新抽取批次、故障和耗时。提交后才会给出诊断。接单前可自行补练，通关以后还能换题。</p>
          <Link to="/progress/?view=voyages#jr-detail-title">查看各站记录 <Icon name="arrow" size={16}/></Link>
        </div>:<Reading row={row} world={world}/>}
        <div>
          {row.record&&<p className="vo-saved">{row.record.last?'已通过':'待订正'}　·　已提交 {row.record.attempts} 次</p>}
          <Exercises id={row.id} plan={plan}/>
        </div>
      </section>
      <Workshop plan={plan}/>
      <Handoff saved={saved}/>
    </main>
  </Layout>;
}
