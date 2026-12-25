import Companion from '../../academy/story/Companion';
import React,{useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {Icon,pad} from '../../academy/common';
import {byId} from '../../academy/world/regions';
import {routeTo} from '../../academy/curriculum';
import {recordAttempt} from '../../academy/learning';
import {useLearning} from '../../academy/useLearning';
import StudyResult from '../../academy/StudyResult';
import {ProjectMode} from '../../academy/verlProject/ProjectCoach';
import TraceDesk from '../../academy/verlProject/TraceDesk';
import Handoff from '../../academy/verlProject/Handoff.jsx';
import {projectProgress,guidanceLabels} from '../../academy/verlProject/route';
import SourceTrail from '../../academy/verlProject/SourceTrail.jsx';
import {Build,Repair,Speed} from '../../academy/verlProject/Workshops';
import EngineerLink from '../../academy/engineer/EngineerLink';
import {engineerProgress} from '../../academy/engineer/route';
import Delivery from '../../academy/verlProject/Delivery';
import '../../academy/verlProject/Project.css';

const labs={source:SourceTrail,repair:Repair,speed:Speed,build:Build};
const transfers={
  source:'你已经知道回信写在哪里了。现在有两次尝试，但收件箱里的编号不太对。',
  repair:'回信终于收齐了。接下来给每个阶段计时，看看时间花在了哪里。',
  speed:'先记住这次对照的条件。接下来要验证，调好系统后，模型本身有没有变化。',
  build:'浏览器已经完成一次更新与恢复实验。打开交付区，用自己的电脑复现。',
};
function Milestone({step,plan,solo,reset}){
  const next=plan.next;
  const {record}=step;
  if(!record)return <Companion stage="work" activity={'project.'+step.id}/>;
  const handoff=plan.handoff?.last?'回看独立交付':plan.handoff?'订正交付工单':'接独立交付工单';
  const finish=plan.handoff?.last?'四步和独立交付都已通过。可以带着交接单继续工程师路线。':
    '四步都已通过。接下来独立读一份新日志，判断修复方案能否上线。';
  return <section className="vp-earned" data-cleared={!!record.last}>
    <div><b>{record.last?'本步已通过':'本步待订正'} · 验收通过 {record.correct} / {record.attempts} 次</b>
      <StudyResult item={'project.'+step.id}/></div>
    <Companion stage="work" activity={'project.'+step.id} help={!record.last}/>
    {step.advice&&<small>最近验收 · {guidanceLabels[step.advice.hint]}{step.advice.solo?' · 曾独立通过':''}</small>}
    <p>{record.last?(next?transfers[step.id]:finish):step.advice?.issue||step.hint}</p>
    {record.last?(next?<Link className="arl-btn vp-next" to={next.path+(solo?'&coach=solo':'')+'#workbench'}>
      {next.retry?'回去订正':'继续'} · {next.label}<Icon name="arrow" size={16}/></Link>:
      <div className="vp-row">
        <a className="arl-btn pc-handoff-link" href="#handoff">{handoff}<Icon name="arrow" size={16}/></a>
        <a href="#delivery" className="arl-link vp-next">查看报告与项目包</a>
      </div>):
      <Link className="arl-link" to={step.guide}>先回看相关课程 <Icon name="book" size={16}/></Link>}
    {plan.complete&&next&&<a className="arl-link pc-handoff-link" href="#handoff">{handoff} →</a>}
    <button type="button" className="arl-link pc-restart" onClick={reset}>
      {solo?'重新独立练习':'关闭带练，独立重做本步'} →</button>
  </section>;
}

function Workshop({step,plan,solo}){
  const [active,setActive]=useState(!solo);
  const [round,restart]=useState(0);
  const Lab=labs[step.id];
  function reset(){
    setActive(false);
    restart(n=>n+1);
    document.getElementById('workbench')?.scrollIntoView({block:'start'});
  }
  return <ProjectMode.Provider value={{active,setActive}}>
    <Lab key={round} passed={step.passed} onSubmit={(ok,meta)=>recordAttempt('stage',step.id,ok,meta)}/>
    <Milestone step={step} plan={plan} solo={!active} reset={reset}/>
  </ProjectMode.Provider>;
}

function SignOff({plan,engineering}){
  const next=engineering.next;
  return <section className="pc-handoff" id="handoff" aria-labelledby="pc-sign">
    <div className="arl-kicker">换一道题<em/>师父只做评审</div>
    <h2 id="pc-sign">独立交付</h2>
    {plan.complete?<Handoff plan={plan} record={plan.handoff}
      onSubmit={(ok,meta)=>recordAttempt('handoff','verl',ok,meta)}>
      <Link className="arl-btn vh-next" to={next?next.path+'#task':engineering.path}>
        {next?'工程师路线 · '+(next.retry?'订正':'')+next.label:'五站已通过 · 回看工程记录'}
        <Icon name="arrow" size={16}/>
      </Link>
    </Handoff>:
      <div className="pc-lock">
        <p>工具已经算对了，助手却没能交卷。完成四步后，你会拿到这份新工单，自己查代码、设计对照实验并交一份上线建议。</p>
        <Link to={plan.next.path+'#workbench'}>已通过 {plan.done} / 4 步 · 继续{plan.next.label} →</Link>
      </div>}
  </section>;
}
export default function VerlProject(){
  const anchors=useBrokenLinks();
  for(const id of ['workbench','delivery','handoff','trace'])anchors.collectAnchor(id);
  const saved=useLearning();
  const plan=projectProgress(saved);
  const {search}=useLocation();
  const browser=useIsBrowser();
  const id=browser?new URLSearchParams(search).get('stage'):null;
  // Stable first visit. Saved scores never move the reader while submitting.
  const step=plan.rows.find(s=>s.id===id)||plan.rows[0];
  const solo=browser&&new URLSearchParams(search).get('coach')==='solo';
  return <Layout title="verl 实战 · 训练一个会用工具的加法助手" description="跟着同一道加法题，读懂 verl 源码、排查回信丢失、比较吞吐、训练一个可恢复的小策略，再接入真实双卡实验。">
    <main className="arl-wrap vp-page">
      <header className="vp-banner">
        <div className="arl-kicker">加法助手实战<em/>第一阶段 · verl</div>
        <h1>训练一个加法助手</h1>
        <p>计算器返回 17 + 51 = 68，模型交卷时却写了 69。跟着这道题找出原因，再训练它正确使用计算结果。</p>
        <div className="vp-row">
          <a href="#workbench"><Icon name="experiment" size={16}/> {solo?'独立练习':'师父带做项目'}</a>
          <a href="#handoff"><Icon name="quiz" size={16}/> 独立交付{plan.handoff?.last?' · 已通过':plan.handoff?' · 待订正':''}</a>
          <a href="#trace">回放 CPU 日志</a>
          <a href="#delivery"><Icon name="cube" size={16}/> 下载项目包</a>
          <Link to="/progress/#project"><Icon name="book" size={16}/> 修炼手记 · {plan.done}/4</Link>
        </div>
      </header>
      {saved.temporary&&<p role="alert">当前浏览器无法可靠保存记录，请在离开前下载已完成的报告。</p>}
      <nav className="vp-tabs" aria-label="verl 实战四步">{plan.rows.map(s=>
        <Link key={s.id} data-stage={s.id} aria-current={s.id===step.id?'step':undefined}
          to={s.path+(solo?'&coach=solo':'')+'#workbench'} data-passed={s.passed}>
          <span>{s.passed?<Icon name="check" size={16}/>:pad(s.number)}</span>
          <div><b>{s.label}</b><small>{s.retry?'待订正':s.passed?'已通过':s.title}</small></div>
        </Link>)}</nav>
      <div className="vp-work" id="workbench">
        <article className="vp-main" data-stage={step.id}>
          <div className="arl-kicker">第 {step.number} / 4 步<em/>{step.label}</div>
          <h2>{step.title}</h2>
          <Workshop key={step.id+solo} {...{step,plan,solo}}/>
        </article>
        <aside className="vp-side">
          <section><h3>这一步交什么？</h3><p>{step.proof}</p>
            <Link className="arl-link" to={step.guide}>先补一课 <Icon name="arrow" size={15}/></Link></section>
          <section><h3>{solo?'独立练习':'师父带做项目'}</h3>
            <p>跟练时先想再点「给点思路」。整轮独立练习且首次验收通过，会在手记留下独立通过记录。</p>
            <Link className="arl-link pc-mode" to={step.path+(solo?'':'&coach=solo')+'#workbench'}>
              {solo?'重新跟师父练':'从头独立练本步'} →</Link>
          </section>
          <section><h3>回到八境练一练</h3>
            {step.realms.map(realm=><div key={realm} className="vp-realm">
              <Link to={routeTo(realm)}><Icon name="map" size={16}/> {byId(realm).place} · {byId(realm).skill}</Link>
              <Link to={'/world/?realm='+realm}>挑战{byId(realm).spirit} →</Link>
            </div>)}</section>
          <section><h3>从哪里开始？</h3>
            <p>手机上顺着四步走即可。这里读真实源码，用教学日志查故障、比性能，再训练一个小策略。只有双卡教程会启动真实的 verl 训练。</p>
            {plan.next&&step.id!==plan.next.id&&<Link className="arl-link" to={plan.next.path+'#workbench'}>接着上次 · {plan.next.label} →</Link>}
            {!plan.next&&<a href="#delivery" className="arl-link">领取报告 →</a>}</section>
        </aside>
      </div>
      <SignOff plan={plan} engineering={engineerProgress(saved)}/>
      <TraceDesk/>
      <Delivery plan={plan}/>
      <section aria-label="下一阶段">
        <h2>下一阶段 · 让加法助手稳定运行</h2>
        <p>保留电脑实验的 <code>events.jsonl</code>，下一站可以用它复查判分。没有电脑也可以用网页示例继续。</p>
        <EngineerLink/>
      </section>
    </main>
  </Layout>;
}
