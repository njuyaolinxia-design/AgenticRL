import VolumeLink from '../academy/volume/VolumeLink';
import {StoryBand} from '../academy/story/Companion';
import Welcome from '../academy/welcome/Welcome';
import ChallengeLink from '../academy/challenge/ChallengeLink';
import EngineerLink from '../academy/engineer/EngineerLink';
import ProjectLink from '../academy/verlProject/ProjectLink';
import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import brush from '../../static/img/brush.woff2';
import river from '../../static/img/river.jpg';
import Head from '@docusaurus/Head';
import {lessons} from '../academy/lessons';
import {Icon,Scene,numerals,Progress} from '../academy/common';
import {lessonTarget,mainQuest} from '../academy/mainQuest';
import {regions} from '../academy/world/regions';
import {orderPlan,relicPath} from '../academy/growth/route';
import spirits from '../../static/img/eight-guardians.webp';
import {dailyStatus} from '../academy/studyClock';
import {useToday} from '../academy/useToday';
import {missions,nextMission} from '../academy/missions.js';
import {useLearning} from '../academy/useLearning';
import {useCurriculum} from '../academy/useCurriculum';
import Panorama from '../academy/Panorama';
import '../academy/Home.css';

function HomeStory(){
  const {saved,world}=useCurriculum();
  return <div className="arl-wrap sn-home"><StoryBand {...{saved,world}}/>
    <Link className="sn-tutor" to="/coach/"><Icon name="experiment" size={21}/>
      <span><b>师父带练</b><small>动手试，卡住再看提示</small></span><Icon name="arrow" size={17}/>
    </Link>
    <Link className="sn-tutor" to="/tutor/"><Icon name="book" size={21}/>
      <span><b>智能师父 · 砚舟答疑</b><small>问概念、拆错题、练一题</small></span><Icon name="arrow" size={17}/>
    </Link>
  </div>;
}

function JournalLink(){
  const {terms,quizzes,battles,trials,modules,project,engineer,challenge,orders,letters,drills,recaps,handoffs,voyages,clock}=useLearning();
  const today=useToday();
  const daily=dailyStatus(clock,today);
  const due=Object.values(clock.reviews).filter(r=>r.due<=today).length;
  const answers=[terms,quizzes,battles,trials,modules,project,engineer,challenge,orders,letters,drills,recaps,handoffs,voyages].filter(Boolean).flatMap(group=>Object.values(group));
  const missed=answers.filter(t=>!t.last).length;
  return <Link className="home-journal" to="/progress/">
    <Icon name="book" size={22}/>
    <b>修炼手记 · 今日 {daily.count}/3</b>
    <span>{missed?missed+' 项待订正，回到错题再试一次':due?due+' 项到期，看看今天该复习什么':daily.count===3?'今日圆满 · 已连续修炼 '+daily.streak+' 天':'答一题，做实验，破一招。查看今日任务'}</span>
    <Icon name="arrow" size={19}/>
  </Link>;
}

function MapLink(){
  const {recommended,done,total}=useCurriculum();
  return <Link className="home-road" to="/map/">
    <Icon name="map" size={21}/><b>知识地图 · {done}/{total}</b>
    <span>{recommended?(recommended.status==='retry'?'待订正':'下一步')+' · '+recommended.next.title:'八境主线已完成，回看知识目录'}</span>
    <Icon name="arrow" size={18}/>
  </Link>;
}

function GrowthLink(){
  const {world,saved}=useCurriculum();
  const plan=orderPlan(saved,world);
  return <Link className="home-growth" to="/growth/">
    <Icon name="seal" size={21}/><b>修炼者成长 · {world.level}</b>
    <span>{plan.next?'委托 '+plan.done+'/3 · '+plan.next.title:'三份委托已通过 · 查看能力与证据'}</span>
    <Icon name="arrow" size={18}/>
  </Link>;
}

function Trail({levels,next,count,resume}){
  return <section className="arl-trail arl-wrap" aria-labelledby="stages">
    <div className="trail-header">
      <h2 className="arl-brush" id="stages">入门六关</h2>
      <div className="trail-divider"/>
      <Progress count={count}/>
      <Link to="/journey/" className="arl-more">课程目录<Icon name="arrow" size={18}/></Link>
    </div>
    <ol className="trail-list">{lessons.map(l=>{
      const done=levels[l.id-1]===2;
      return <li key={l.id}>
        <Link to={resume(l.id).path} className={'trail-stop'+(next===l.id?' current':'')+(done?' done':'')}>
          <Scene id={l.id}/>
          <span className="stage-num">{done?<Icon name="check" size={15}/>:numerals[l.id]}</span>
          <span className="stage-desc"><b>{l.scene}</b><small>{l.concept}</small></span>
          {done&&<span className="sr-only">已通关</span>}
          <Icon name="arrow" size={17}/>
        </Link>
      </li>;
    })}</ol>
  </section>;
}

function MissionLink(){
  const {evidence}=useLearning();
  const next=nextMission(evidence);
  const done=missions.filter(m=>evidence[m.id]).length;
  return <Link className="first-mission" to={next?.path||'/progress/#evidence'}>
    <small>{next?next.label+' · '+next.place:'宗门任务'}　已通过 {done} / {missions.length}</small>
    <b>{next?.question||'七项任务全部通过，回手记挑一项重新挑战。'} <Icon name="arrow" size={18}/></b>
  </Link>;
}

function LearningPath(){
  return <nav className="home-route" aria-label="推荐学习顺序">
    <Link to="/journey/"><Icon name="book"/><b>入门六关</b><span>学基础</span></Link>
    <Icon name="arrow" size={17}/>
    <Link className="atlas-link" to="/world/"><Icon name="map"/><b>AI Infra 江湖</b><span>八境历练<span className="route-note"> · 边玩边测</span></span></Link>
    <Icon name="arrow" size={17}/>
    <Link to="/systems/"><Icon name="experiment"/><b>系统实战</b><span>跑代码</span></Link>
  </nav>;
}

function Milestones({task,world,course,saved}){
  const today=useToday();
  if(task.first)return <LearningPath/>;
  const {kind,region}=task;
  const i=regions.indexOf(region);
  const ferry=world.relics.includes('ferry');
  const {count}=dailyStatus(saved.clock,today);
  const due=Object.values(saved.clock.reviews).filter(r=>r.due<=today).length;
  const later=course.next>1&&course.next<=4&&!world.passed.includes('ferry');
  const caption=kind==='battle'?region.place+' · '+region.spirit:
    kind==='trial'?region.reward+'已入囊':
    kind==='lab'?'下一站 · '+region.place:
    kind==='lesson'?(later&&ferry?'观水印已入囊':'入门六关'):
    kind==='finish'?'主线完成':'工程实战';
  const detail=kind==='battle'?region.reward+'能帮你做什么？':
    kind==='trial'?'突破后获得'+region.place+'道印':
    kind==='lab'?'做好实验，再战'+region.spirit:
    kind==='lesson'?(later&&ferry?'学完第四关，试试突破':'已经点亮 '+course.count+' / 6 盏灯'):
    '八境已通 · 查看学习记录';
  return <details className="quest-road">
    <summary>
      {i>=0?<i aria-hidden="true" style={{backgroundImage:'url('+spirits+')',backgroundPosition:i%4*100/3+'% '+(i<4?0:100)+'%'}}/>:
        <Icon name="seal" size={26}/>}
      <span><b>{caption}</b><small>{detail}</small></span>
      <span className="quest-day">今日修炼 {count}/3</span>
      <Icon name="chevron" size={18}/>
    </summary>
    <div className="quest-more">
      {region&&<p>{kind==='battle'?region.reward+'的用法　'+region.power:region.tool}</p>}
      {!!world.relics.length&&<div className="quest-relics"><b>我的法宝</b>
        {regions.filter(r=>world.relics.includes(r.id)).map(r=>
          <Link key={r.id} to={relicPath(r.id)}>{r.reward}{world.equipped===r.id?' · 已佩戴':''}</Link>)}
      </div>}
      <Link to="/progress/">今日修炼 {count}/3 · {due?'有 '+due+' 项待复习':'查看任务和复习安排'} <Icon name="arrow" size={16}/></Link>
    </div>
    <LearningPath/>
  </details>;
}

function Shelf({icon,title,info,children}){
  return <details className="home-shelf">
    <summary className="arl-wrap">
      <Icon name={icon} size={22}/><b>{title}</b><span>{info}</span><Icon name="chevron" size={19}/>
    </summary>
    {children}
  </details>;
}

function Advanced(){
  return <>
    <nav className="fast-track" aria-label="进阶直达">
      <span><Icon name="compass" size={20}/>已有 RL 基础？</span>
      {[
        ['/systems/','系统实战'],['/infra/','工程进阶'],
        ['/docs/frameworks/verl/intro/','verl 教程'],['/docs/frameworks/uni-agent/intro/','Uni-Agent 教程']
      ].map(([url,label])=><Link key={url} to={url}>{label}<Icon name="arrow" size={16}/></Link>)}
    </nav>
    <div className="arl-wrap course-paths home-paths">
      <MissionLink/>
      <ProjectLink/>
      <EngineerLink/>
      <ChallengeLink/>
      <Link to="/foundations/"><small>零基础 · 预备课</small><b>第一次读 Python，怎样看懂每一行？ <Icon name="arrow" size={18}/></b></Link>
      <Link to="/docs/advanced/sandbox/#receipts"><small>独立排障 · 回执验收</small><b>交了八份，回执为什么多了？ <Icon name="arrow" size={18}/></b></Link>
      <Link to="/docs/labs/verl-reissue/"><small>可靠性实验 · 两版源码对照</small><b>采样中断，怎样少重跑两份答卷？ <Icon name="arrow" size={18}/></b></Link>
      <Link to="/library/"><small>视频与教材 · 中英文导读</small><b>带着一个问题，挑一堂公开课 <Icon name="arrow" size={18}/></b></Link>
    </div>
    <section className="home-read arl-wrap" aria-label="延伸阅读">
      <Link to="/practice/"><small>框架实践</small><b>带着问题读 11 个框架的源码</b><Icon name="arrow"/></Link>
      <Link to="/blog/"><small>问道手记 · 技术博客</small><b>训练慢在哪儿？中断后从哪一步继续？</b><Icon name="arrow"/></Link>
    </section>
  </>;
}

export default function Home(){
  const {course,saved,world}=useCurriculum();
  const {levels,next,count,recent}=course;
  const task=mainQuest({course,saved,world});
  const berth=task.id==='ferry'?1:course.berth;
  const resume=id=>lessonTarget(id,course,saved);
  return <Layout title="从零搭建强化学习系统 · RL Infra" description="问道 AI Infra 第一卷「山河问道」。从帮小船避开礁石开始，走进 AI Infra 江湖，在八境历练中学习强化学习系统（RL Infra），动手读 verl 源码、定位训练故障、优化性能。">
    <Head><link rel="preload" href={river} as="image"/><link rel="preload" href={brush} as="font" type="font/woff2" crossOrigin="anonymous"/></Head>
    <main className="arl-home">
      <Welcome next={next} resume={resume}/>
      <Panorama {...{river,levels,next,count,berth,recent,resume,task}}/>
      <Milestones {...{task,world,course,saved}}/>
      <VolumeLink saved={saved}/>
      <div className="home-shelves">
        <Shelf icon="compass" title="需要帮助" info="新手指南、师父带练与答疑">
          <div className="arl-wrap home-help">
            <Link to="/?guide=1" data-guide="open">试试新手指南 <Icon name="arrow" size={16}/></Link>
            <span>练习操作、找回错题，演练不计分。</span>
          </div>
          <HomeStory/>
        </Shelf>
        <Shelf icon="seal" title="学习记录" info={'已通关 '+count+' / 6 · 查看手记与错题'}>
          <Trail {...{levels,next,count,resume}}/>
          <div className="arl-wrap home-next"><JournalLink/><MapLink/><GrowthLink/></div>
        </Shelf>
        <Shelf icon="cube" title="进阶课程" info="工程实战、框架教程与资料">
          <Advanced/>
        </Shelf>
      </div>
    </main>
  </Layout>;
}
