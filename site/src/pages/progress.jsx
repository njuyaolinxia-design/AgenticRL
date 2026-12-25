import VolumeLink from '../academy/volume/VolumeLink';
import React,{useRef,useState,useSyncExternalStore} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import {useHistory,useLocation} from '@docusaurus/router';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {cultivation} from '../academy/cultivation';
import {mainQuest} from '../academy/mainQuest';
import {curriculum,foundations,routeTo} from '../academy/curriculum';
import {orderPlan} from '../academy/growth/route';
import {labLink,recommendLab} from '../academy/coach/model';
import {coachLink} from '../academy/tutor/catalog';
import {storyPlan} from '../academy/story/route';
import {challengeProgress,tickets,draftName} from '../academy/challenge/route';
import {engineerProgress} from '../academy/engineer/route';
import {projectProgress,guidanceLabels} from '../academy/verlProject/route';
import {missions} from '../academy/missions.js';
import Training from '../academy/Training';
import {useToday} from '../academy/useToday';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {Icon,useProgress} from '../academy/common';
import {useLearning} from '../academy/useLearning';
import {resetLearning} from '../academy/learning';
import {accuracy,journal,kinds} from '../academy/journal';
import {describe,subscribe,snapshot,serverSnapshot,isTemporary} from '../academy/world/progress';
import {regions,totalMoves,byId} from '../academy/world/regions';
import '../css/journal.css';

function Portrait({region}){
  const index=regions.indexOf(region);
  return <span className="jr-spirit" aria-hidden="true">
    <i style={{backgroundPosition:index%4*100/3+'% '+(index<4?0:100)+'%'}}/>
  </span>;
}

function Offer({next,weak,quest}){
  const region=byId(next.topic);
  if(quest)return <section className="jr-offer" aria-labelledby="jr-goal">
    <div className="arl-kicker">主线任务<em/>{quest.label}</div>
    <h2 id="jr-goal">{quest.title}</h2>
    <p>{quest.progress} · {quest.hint}</p>
    <div className="jr-actions"><Link className="arl-btn" to={quest.path}>{quest.action}<Icon name="arrow" size={18}/></Link></div>
  </section>;
  return <section className="jr-offer" aria-labelledby="jr-goal">
    <div className="arl-kicker">{weak.length?'优先复练':next.spaced?'间隔复习':next.group==='trials'?'突破在即':'下一步修炼'}<em/>{region.skill}</div>
    <h2 id="jr-goal">{next.title}</h2>
    <p>{next.reason}</p>
    <div className="jr-actions">
      <Link className="arl-btn" to={next.path}>{next.action}<Icon name="arrow" size={18}/></Link>
      {next.wrong&&<Link className="arl-link" to={coachLink(next)}>请师父讲错题 →</Link>}
      {next.wrong&&<Link className="arl-link" to={next.guide}><Icon name="book" size={16}/>先看相关课</Link>}
    </div>
  </section>;
}

const trainingViews=['daily','review','trials'];
const names={voyages:'小船实验',all:'八境总览',weak:'待复练',fixed:'已订正',todo:'未完成',
  terms:'术语小测',labs:'互动实验',quizzes:'课程答题',battles:'八境招式',modules:'知识自测',project:'verl 综合实战',engineer:'工程师路线',challenge:'独立挑战',orders:'实战委托',letters:'师徒回信',drills:'师父随堂练',recaps:'带练复盘',handoffs:'独立交付'};
function Metrics({data,world,view,select}){
  const {byGroup:g,completed:c,quiz:q}=data;
  const rows=[
    ['terms','book','术语答对',c.terms,g.terms.length,'未测 '+g.terms.filter(t=>!t.record).length+' 个词'],
    ['labs','experiment','实验完成',c.labs,g.labs.length,'还剩 '+(g.labs.length-c.labs)+' 项'],
    ['quizzes','quiz','首答正确率',q.first,q.seen,q.seen?'课程题 '+q.first+' / '+q.seen+' 答对':'答完课程题后显示'],
    ['battles','compass','八境破招',world.solved,totalMoves,'一击破招 '+world.perfect+' 招'],
  ];
  return <div className="jr-metrics" role="group" aria-label="按练习类型查看明细">
    {rows.map(([id,icon,title,n,total,detail])=>
      <button type="button" key={id} aria-pressed={view===id} data-group={id} onClick={()=>select(id,true)}>
        <span><Icon name={icon} size={18}/>{title}<Icon name="arrow" size={15}/></span>
        <strong>{id==='quizzes'?(q.rate===null?'待测':q.rate+'%'):<>{n}<small> / {total}</small></>}</strong>
        <span className="jr-line" aria-hidden="true"><i style={{width:(total?n/total*100:0)+'%'}}/></span>
        <small>{detail}</small>
      </button>)}
  </div>;
}

function Checklist({items}){
  return <ul className="jr-tasks">{items.map(t=>{
    const {id,group,label,record,wrong,locked}=t;
    const description=group==='labs'?t.hint:record?
      '首答'+(record.first?'正确':'有误')+' · 共答对 '+record.correct+' / '+record.attempts+' 次':
      locked?(group==='orders'?'先完成「'+t.prior.title+'」，或通过相关考核':group==='battles'?'先通过上一招':'先答对第一题'):t.cleared?'保留过关记录，复练可补测':'';
    const body=<>
      <div><small>{kinds[group]||'考核'} · {byId(t.topic).skill}</small><b>{t.title}</b>
        {t.prompt&&<span>{t.prompt}</span>}
        {description&&<span>{description}</span>}
        {group==='project'&&t.advice&&<span>上次{guidanceLabels[t.advice.hint]}{t.advice.solo?' · 曾独立通过':''}</span>}
        {['engineer','challenge','orders','letters','drills','recaps','handoffs','voyages'].includes(group)&&!wrong&&record?.proof&&<span>{record.proof}</span>}
        {wrong&&<span className="jr-hint">{t.hint}</span>}
      </div>
      <strong>{label}{(!locked||group==='orders')&&<Icon name="arrow" size={16}/>}</strong>
    </>;
    return <li key={group+id} data-item={group+'-'+id} data-wrong={wrong}>
      {locked&&group!=='orders'?<div aria-disabled="true">{body}</div>:<Link to={t.path}>{body}</Link>}
      {wrong&&!locked&&<Link className="jr-ask" to={coachLink(t)}>请师父讲讲这题 →</Link>}
    </li>;
  })}</ul>;
}

function Areas({areas,world}){
  const [open,toggle]=useState('');
  return <div className="jr-areas">{areas.map(({region,items,done,missed})=>{
    const {id,skill,place,moves,reward}=region;
    const active=open===id;
    return <section className="jr-topic" key={id}>
      <h3><button type="button" aria-expanded={active} onClick={()=>toggle(active?'':id)}>
        <Portrait region={region}/>
        <span className="jr-name"><b>{skill}</b><small>{place} · {world.scores[id]}/{moves.length} 招</small></span>
        <span className="jr-chart">
          <span>{done} / {items.length} 项</span>
          <span className="jr-line" aria-hidden="true"><i style={{width:100*done/items.length+'%'}}/></span>
        </span>
        <span className="jr-state" data-missed={!!missed}>{missed?missed+' 项待复练':done===items.length?'已完成':done?'修炼中':'待探索'}</span>
        <Icon name="chevron" size={18}/>
      </button></h3>
      {active&&<div className="jr-open">
        <div><span>{world.relics.includes(id)?'已获':'通关可得'}{reward} · {region.spirit}</span>
          <Link to={'/world/?realm='+id}>前往{place} <Icon name="arrow" size={16}/></Link>
        </div>
        <Checklist items={[...items].sort((a,b)=>Number(b.wrong)-Number(a.wrong))}/>
      </div>}
    </section>;
  })}</div>;
}

function Review({data,world,view,select,heading}){
  const {weak,fixed,all,byGroup,areas}=data;
  const todo=all.concat(byGroup.modules,byGroup.project,byGroup.engineer,byGroup.challenge,byGroup.orders,byGroup.letters,byGroup.drills,byGroup.recaps,byGroup.handoffs,byGroup.voyages).filter(t=>!t.done&&!t.wrong);
  const lists={weak,fixed,todo,...byGroup};
  const items=lists[view];
  const stats=['terms','quizzes','battles','modules','project','engineer','challenge','orders','letters','drills','recaps','handoffs','voyages'].includes(view)&&accuracy(items);
  const info={
    all:'这里按复习主题归类术语、实验、课程题和招式。知识地图按上课顺序安排，自测单独统计。',
    weak:'最近一次答错的题目、招式和考题在这里。先练错得多的，订正后会自动移出。',
    fixed:'这些题曾答错，最近一次已答对。隔一段时间换个思路再做一次。',
    todo:'还没完成的基础练习、知识自测、师徒回信、师父随堂练、带练复盘和项目验收。按关卡顺序解锁的题目和招式会标明前置步骤。',
    labs:'完成每个实验列出的操作就会点亮记录。重做同一实验只记一项。',
    quizzes:'含六关的 12 道题和 verl、Uni-Agent 的 2 道框架题。每题仅第一次作答计入首答正确率。',
    voyages:'小船实验共八站，外加一次独立验收。只有提交才记分，改对后可在「已订正」中回顾。电脑报告单独记录。',
    handoffs:'四步通过后，提交独立交付方案。只记完整提交，修订后仍保留首答。',
    recaps:'每个实验完成后解锁一道复盘题。首答和订正分开记录，答错可以回去重新操作。',
    drills:'八境各三阶。按境地和难度记一项，换题不重复增加项目。错题保留上次的题目，答对后安排复习。',
    letters:'每章一封。点开记录就能回到回信题。答对一次，这一步就算完成。再练时答错会列为待复练，已完成的步骤保留。',
    orders:'三份实战委托都可换题重练。首次验收通过会获得配饰，重练出错会进入待复练，保留以往的通过记录。',
    challenge:'每份工单首次提交计入首答率。新一轮不看提示且一次通过，会留下独立通过记录。手记保留以往通过的方案，重练出错后仍可订正。',
    engineer:'每站提交验收后才计分。这里保留最近通过时的方案，重练答错会提示具体原因和复练入口。',
    project:'四个阶段分别验收。重练出错会进入待复练，保留此前通过的成绩。CPU 文件核对不参与正确率。',
    modules:'每个知识点有一道新情境题。首答只统计一次，最近答错会进入待复练，订正后更新地图进度。',
    terms:'每个词有一道情境题，最近一次答对就计入「术语答对」。查词和看解释不计分。',
    battles:'每一招独立记录。复练失误会提示回顾，已获得的星、法印和最高破招进度都会保留。',
  };
  return <section className="jr-detail" aria-labelledby="jr-detail-title">
    <div className="jr-tabs" role="group" aria-label="按掌握情况筛选">
      {['all','weak','fixed','todo'].map(key=>
        <button key={key} type="button" data-view={key} aria-pressed={key===view}
          onClick={()=>select(key)}>{names[key]}{lists[key]&&<b>{lists[key].length}</b>}</button>)}
    </div>
    <div className="jr-info">
      <h2 id="jr-detail-title" ref={heading} tabIndex={-1}>{view==='all'?'知识掌握情况':names[view]}
        {items&&<small>{items.length} 项</small>}</h2>
      <p>{info[view]}</p>
      {stats&&<p className="jr-stats">{stats.seen?
        <>首答正确率 {stats.rate}%（{stats.first}/{stats.seen}）　含重试共答对 {stats.correct} / {stats.attempts} 次</>:'还没有作答记录，正确率待测。'}</p>}
    </div>
    {!items?<Areas areas={areas} world={world}/>:items.length?<Checklist items={items}/>:
      <div className="jr-empty">
        <p>{view==='weak'?'没有待复练的错题。':view==='fixed'?'暂无订正记录。':'全部练习都完成了。'}</p>
        <Link to={data.next.path}>{data.next.action} <Icon name="arrow" size={16}/></Link>
      </div>}
  </section>;
}

function RouteProgress({route,view,select}){
  const {recommended,items,complete,done,total,retries,counts}=route;
  const tests=counts.find(c=>c.kind==='modules');
  return <section className="jr-route" aria-label="八境学习主线">
    <div>
      <Link to="/map/"><Icon name="map" size={19}/> 八境主线 · 已完成 {complete} 境</Link>
      <span>全程 {done} / {total} 项</span>
    </div>
    <nav aria-label="各境学习清单">
      {items.map(s=><Link key={s.id} to={routeTo(s.id)} data-state={s.status}>
        {s.place}<small>{s.status==='retry'?'待订正':s.done+' / '+s.total}</small>
      </Link>)}
    </nav>
    <div>
      {recommended?<Link to={routeTo(recommended.id)}>接着学 · {recommended.place} <Icon name="arrow" size={16}/></Link>:
        <Link to="/docs/advanced/capstone/">继续练 · verl 综合实验</Link>}
      <button type="button" data-group="modules" aria-pressed={view==='modules'} onClick={()=>select('modules',true)}>
        知识自测 {tests.done}/{tests.total}{!!retries.length&&' · '+retries.length+' 道待订正'} <Icon name="arrow" size={16}/>
      </button>
    </div>
  </section>;
}

function Project({saved,select,view}){
  const plan=projectProgress(saved);
  return <section className="jr-route jr-project" id="project" aria-label="verl 综合实战">
    <div><Link to={plan.path}><Icon name="cube" size={19}/> verl · 训练加法助手</Link>
      <span>验收 {plan.done}/4 · 独立通过 {plan.rows.filter(t=>t.advice?.solo).length}/4</span></div>
    <p>师父陪你读源码、查故障、测性能，再跑六步训练。全程自己练且首次验收通过，记为独立通过。</p>
    <nav aria-label="选择实战阶段">{plan.rows.map(s=>
      <Link key={s.id} data-part={s.id} to={s.path} data-state={s.retry?'retry':s.passed?'done':s===plan.next?'current':'open'}>
        {s.label}<small>{s.retry?'待订正':s.passed?'已通过':'待练习'}</small>
      </Link>)}</nav>
    <div><Link to={plan.path}>{plan.next?(plan.next.retry?'先订正':'接着做')+' · '+plan.next.label:'下载报告'} <Icon name="arrow" size={16}/></Link>
      <button type="button" data-group="project" aria-pressed={view==='project'} onClick={()=>select('project',true)}>验收记录 <Icon name="arrow" size={16}/></button>
    </div>
    {plan.complete&&<div>
      <Link to="/projects/verl/#handoff">独立交付 · {plan.handoff?.last?'已通过':plan.handoff?'待修订':'接新工单'} →</Link>
      <button type="button" data-group="handoffs" aria-pressed={view==='handoffs'} onClick={()=>select('handoffs',true)}>评审记录 →</button>
    </div>}
    {plan.handoff&&<p>{plan.handoff.last?plan.handoff.proof:plan.handoff.message}</p>}
    <Link className="jr-cpu" to="/projects/verl/#trace">回放 CPU 训练日志 · 跟踪一份答卷 →</Link>
    <Link className="jr-cpu" to="/projects/verl/#delivery">{plan.cpu?'CPU 报告已核对 · 查看双卡实验':'电脑练习 · 下载项目包或核对 CPU 报告'} →</Link>
  </section>;
}

function CoachSummary({data,saved,select,view}){
  const rows=data.byGroup.recaps;
  const unassisted=rows.filter(t=>saved.coaching[t.id]?.hint===0);
  const {lab,mode,why}=recommendLab(saved);
  return <section id="coach" className="jr-route">
    <div><Link to="/coach/"><Icon name="experiment" size={18}/> 师父带练 · 实验簿</Link>
      <span>最近一次未用提示 {unassisted.length} 项 · 复盘答对 {rows.filter(t=>t.done).length} / {rows.length} 项</span></div>
    <p>{why}</p>
    <div><Link to={labLink(lab.id,mode)}>{mode==='review'?'复盘':mode==='solo'?'独立练习':'跟练'} · {lab.title} →</Link>
      <button type="button" data-group="recaps" aria-pressed={view==='recaps'} onClick={()=>select('recaps',true)}>复盘明细 <Icon name="arrow" size={16}/></button></div>
  </section>;
}

function TutorSummary({data,select,view}){
  const rows=data.byGroup.drills;
  const tried=rows.filter(t=>t.record);
  const missed=tried.filter(t=>t.wrong);
  const first=data.weak[0];
  return <section id="tutor" className="jr-route jr-tutor">
    <div><Link to="/tutor/"><Icon name="book" size={18}/> 智能师父 · 砚舟答疑</Link>
      <span>随堂练答对 {tried.length-missed.length}/{rows.length} 项 · 待订正 {missed.length} 项</span></div>
    <p>{first?'师父建议先拆解「'+first.title+'」。':'遇到不懂的概念，直接问师父。可以换个例子，也可以按手记安排今天的练习。'}</p>
    <div><Link to={first?coachLink(first):'/tutor/'}>{first?'请师父讲错题':'去问师父'} →</Link>
      <button type="button" data-group="drills" aria-pressed={view==='drills'} onClick={()=>select('drills',true)}>随堂练明细 <Icon name="arrow" size={16}/></button></div>
  </section>;
}

function Story({saved,world,select,view}){
  const plan=storyPlan(saved,world);
  const steps=plan.rows.reduce((sum,c)=>sum+c.steps.length,0);
  const next=plan.next;
  const action=!next?'回看结局':next.retry?'先订正':next.started?'接着练':'去收信';
  return <section className="jr-route jr-story" id="story" aria-label="师徒同行 · 八境来信">
    <div><Link to={plan.path}><Icon name="book" size={19}/> 师徒同行 · 八境来信</Link>
      <span>完成 {plan.done}/{plan.total} 章 · 回信通过 {plan.replies}/{plan.total} 封 · 共 {plan.progress}/{steps} 步</span>
    </div>
    <p>{next?.retry?next.retry.detail:'跟着砚舟师父做实验、战灵兽、写回信、得道印，再完成实战。每章五步，已做的练习自动计入。'}</p>
    <nav aria-label="选择师徒同行章节">{plan.rows.map(c=>
      <Link key={c.id} to={c.chapter} data-chapter={c.id} data-state={c.retry?'retry':c.complete?'done':c===next?'current':'open'}>
        {c.region.place}<small>{c.retry?'待订正':c.complete?'已完成':c.done+'/'+c.steps.length+' 步'}</small>
      </Link>)}</nav>
    <div><Link to={plan.path}>{action}{next&&' · '+next.region.place+' · '+next.next.label} <Icon name="arrow" size={16}/></Link>
      <button type="button" data-group="letters" aria-pressed={view==='letters'} onClick={()=>select('letters',true)}>回信明细 <Icon name="arrow" size={16}/></button>
    </div>
  </section>;
}

function Growth({saved,world,select,view}){
  const {rows,next,done}=orderPlan(saved,world);
  return <section className="jr-route jr-growth" id="growth" aria-label="修炼者成长与实战委托">
    <div><Link to="/growth/"><Icon name="seal" size={19}/> 修炼者成长</Link>
      <span>法宝 {world.relics.length}/8 · 委托 {done}/3</span></div>
    <p>{next?.retry?next.record.message:'佩戴八境法宝，帮加法工坊查错。每通过一份新委托，获得一件配饰。验收通过也能完成今日「知」。'}</p>
    <nav aria-label="三份实战委托">{rows.map(t=>
      <Link key={t.id} data-order={t.id} to={t.path} data-state={t.retry?'retry':t.done?'done':t===next?'current':'open'}>
        {t.label}<small>{t.status}</small>
      </Link>)}</nav>
    <div><Link to="/growth/#skills">查看六项能力 <Icon name="arrow" size={16}/></Link>
      <button type="button" data-group="orders" aria-pressed={view==='orders'} onClick={()=>select('orders',true)}>委托明细 <Icon name="arrow" size={16}/></button>
    </div>
  </section>;
}

function Engineering({saved,select,view}){
  const {rows,done,next,path}=engineerProgress(saved);
  const last=saved.latest?.group==='engineer'&&rows.find(s=>s.id===saved.latest.id);
  return <section className="jr-route jr-engineer" id="engineer" aria-label="RL Infra 工程师路线">
    <div><Link to={path}><Icon name="compass" size={19}/> RL Infra 工程师路线</Link>
      <span>独立验收 {done} / 5 站</span></div>
    {last?<p>上次在{last.label}，{last.retry?'还要复练。':'验收通过。'}{last.record.message||last.record.proof}</p>:
      <p>接手加法助手，先查评分故障，再调显存和速度，最后交付系统设计。每站通过可完成今日「知」。</p>}
    <nav aria-label="工程师路线五站">{rows.map(s=>
      <Link key={s.id} data-station={s.id} to={s.path} data-state={s.retry?'retry':s.passed?'done':s===next?'current':'open'}>
        {s.label}<small>{s.status}</small>
      </Link>)}</nav>
    <div><Link to={path}>{next?(next.retry?'先订正':done?'接着做':'开始')+' · '+next.label:'查看工程实践记录'} <Icon name="arrow" size={16}/></Link>
      <button type="button" data-group="engineer" aria-pressed={view==='engineer'} onClick={()=>select('engineer',true)}>验收明细 <Icon name="arrow" size={16}/></button>
    </div>
  </section>;
}

function Challenges({saved,select,view}){
  const plan=challengeProgress(saved);
  const action=plan.next?(plan.next.retry?'订正':'接单')+' · '+plan.next.label:
    plan.repeat?'换题复测 · '+plan.repeat.label:'回看四案';
  return <section className="jr-route jr-cases" id="challenge" aria-label="工程师独立挑战">
    <div><Link to={plan.path}><Icon name="search" size={19}/> 工程师独立挑战</Link>
      <span>通过 {plan.done}/4 · 独立通过 {plan.solo}/4</span></div>
    <p>找证据，做对照，提交修复。可随时求助。新一轮不看提示且首次提交就通过，记为独立通过。</p>
    <nav aria-label="四份故障工单">{plan.rows.map(t=>
      <Link key={t.id} data-case={t.id} to={t.path} data-state={t.retry?'retry':t.passed?'done':t===plan.next?'current':'open'}>
        {t.label}<small>{t.status}</small>
      </Link>)}</nav>
    {plan.next?.retry&&<p>{plan.next.record.message}</p>}
    <div><Link to={plan.path}>{action} <Icon name="arrow" size={16}/></Link>
      <button type="button" data-group="challenge" aria-pressed={view==='challenge'} onClick={()=>select('challenge',true)}>工单明细 <Icon name="arrow" size={16}/></button></div>
  </section>;
}

const checks=[
  ...foundations,
  ...missions.map(m=>[m.id,m.label+' · '+m.name,m.task,m.path]),
];
function Evidence({evidence}){
  const count=checks.filter(([id])=>evidence[id]).length;
  const completed=missions.filter(m=>evidence[m.id]).length;
  return <section className="jr-evidence" id="evidence" aria-labelledby="evidence-title">
    <h2 id="evidence-title">实操验收 <small>已通过 {count} / {checks.length}</small></h2>
    <p>先做四项基础练习，再接七份宗门任务。可以跳着做，独立验收通过才留印。这里的成绩与每日三课、八境道印分开记录。</p>
    <div>{checks.map(([id,label,task,path])=>
      <Link key={id} to={path} data-evidence={id} data-earned={!!evidence[id]}>
        <span><b>{label}</b><small>{task}</small></span>
        <strong>{evidence[id]?'已通过':'去验收'} <Icon name={evidence[id]?'check':'arrow'} size={16}/></strong>
      </Link>)}
    </div>
    {completed===missions.length&&<aside className="jr-finish">
      <h3><Icon name="seal" size={21}/> 七项宗门任务已通过</h3>
      <p>合上报告，试着向同伴解释下面三件事。哪一题说不清，就再做一次对应的实验。</p>
      <ol>
        <li><Link to="/missions/grpo/#repair">模型拿了满分，为什么答对的概率却没变？</Link></li>
        <li><Link to="/missions/verl/#repair">改了标准差，怎样证明旧实验还能复现？</Link></li>
        <li><Link to="/missions/platform/#repair">掉线后还剩一组在等，下一轮来得及补吗？</Link></li>
      </ol>
      <Link className="arl-link" to="/docs/advanced/capstone/">下一步 · 用真实源码检查 verl 实验环境 <Icon name="arrow" size={16}/></Link>
    </aside>}
  </section>;
}

function hasDraft(){
  try{return tickets.some(t=>!!window.localStorage.getItem(draftName(t.id)));}
  catch{return false;}
}
function Storage({saved,temporary}){
  const browser=useIsBrowser();
  const [confirm,ask]=useState(false);
  return <details className="jr-storage">
    <summary>记录规则与本机存档</summary>
    <p>上方的首答正确率只统计有作答记录的课程题。术语和招式可分别点开查看正确率。每题只取第一次，重试不改首答。最近一次答错就列为待复练，答对后移到已订正。完成实验表示做过指定操作。</p>
    <p>每项练习归到一个主题。主题进度按已完成实验、最近答对的项目和旧版已通过项目计算。旧存档保留灯火和破招，缺少的首答记录不参与正确率计算。</p>
    <p>{temporary?'此时无法可靠保存，刷新可能丢失进度。':'所有记录只保存在当前浏览器。换设备不会同步，清除站点数据会移除存档。'}</p>
    {confirm?<div className="jr-confirm">
      <p>清空所有作答明细（含小船实验与实机验收、知识自测、verl 项目和工程师路线）、架构设计草稿、独立挑战记录与草稿、师徒回信、师父随堂练、带练与复盘、独立交付、实战委托及配饰、实操验收、实验记录、每日进度、连续天数和复习计划？灯火、停靠位置、八境破招、法宝、考核最佳成绩与道印会保留。此操作无法撤销。</p>
      <button type="button" className="arl-link" onClick={()=>ask(false)}>取消</button>
      <button type="button" className="arl-danger" onClick={()=>{resetLearning('journal');ask(false);}}>确认清空手记</button>
    </div>:<button type="button" className="arl-link" disabled={!(browser&&hasDraft())&&!saved.latest&&!saved.clock.days.length&&!['terms','labs','quizzes','battles','trials','evidence','modules','project','engineer','challenge','orders','letters','drills','recaps','handoffs','voyages'].some(k=>Object.keys(saved[k]).length)} onClick={()=>ask(true)}>清空手记明细</button>}
  </details>;
}
export default function Journal(){
  const links=useBrokenLinks();
  links.collectAnchor('training');
  links.collectAnchor('boat');
  links.collectAnchor('jr-detail-title');
  links.collectAnchor('evidence');
  links.collectAnchor('project');
  links.collectAnchor('engineer');
  links.collectAnchor('challenge');
  links.collectAnchor('growth');
  links.collectAnchor('story');
  links.collectAnchor('tutor');
  links.collectAnchor('coach');
  const day=useToday();
  const history=useHistory();
  const {pathname,search}=useLocation();
  const browser=useIsBrowser();
  const requested=new URLSearchParams(browser?search:'').get('view');
  const view=Object.hasOwn(names,requested)?requested:'all';
  const heading=useRef();
  const course=useProgress();
  const world=describe(useSyncExternalStore(subscribe,snapshot,serverSnapshot));
  const saved=useLearning();
  const base=journal(saved,course,world);
  const plan=cultivation(base,saved,world,day);
  const data={...base,weak:plan.weak,fixed:plan.fixed,next:plan.next};
  // Keep corrections and spaced reviews actionable. After a main-path
  // activity use the same next step as the home page, not another daily goal.
  const following=course.count&&!plan.weak.length&&!plan.next.spaced&&
    ['quizzes','labs','battles','trials'].includes(saved.latest?.group);
  const quest=following?mainQuest({course,saved,world}):null;
  const temporary=browser&&(saved.temporary||course.volatile||isTemporary());
  function select(key,scroll=false){
    history.replace({pathname,search:key==='all'?'':'?view='+key,hash:trainingViews.includes(key)?'#training':''});
    if(scroll)requestAnimationFrame(()=>{
      heading.current?.focus({preventScroll:true});
      heading.current?.closest('section')?.scrollIntoView({block:'start'});
    });
  }
  return <Layout title="修炼手记" description="看懂自己的术语小测、实验操作、答题正确率和八境修炼进度，找到下一步该练的内容。">
    <main className="arl-wrap jr-page">
      <header className="jr-header"><h1 className="arl-brush">修炼手记</h1>
        <div><Link to="/?guide=1">新手指南</Link><i/><Link to="/journey/">点灯 {course.count}/6</Link><i/><Link to="/world/">{world.level} · 道印 {world.passed.length}/8</Link></div>
      </header>
      {temporary&&<p className="jr-alert" role="alert">浏览器存储不可用，本次学习记录可能在刷新后丢失。</p>}
      <Offer next={data.next} weak={data.weak} quest={quest}/>
      <Training {...{world,plan,select}} view={requested}/>
      <VolumeLink saved={saved} journal/>
      <TutorSummary {...{data,select,view}}/>
      <CoachSummary {...{data,saved,select,view}}/>
      <Story {...{saved,world,select,view}}/>
      <Growth {...{saved,world,select,view}}/>
      <RouteProgress route={curriculum(saved,course,world)} {...{view,select}}/>
      <Project {...{saved,select,view}}/>
      <Engineering {...{saved,select,view}}/>
      <Challenges {...{saved,select,view}}/>
      <Evidence evidence={saved.evidence}/>
      <Metrics {...{data,world,view,select}}/>
      <Review {...{data,world,view,select,heading}}/>
      <Storage {...{saved,temporary}}/>
    </main>
  </Layout>;
}
