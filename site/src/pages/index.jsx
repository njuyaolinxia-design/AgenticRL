import {StoryBand} from '../academy/story/Companion';
import Welcome from '../academy/welcome/Welcome';
import {orderPlan} from '../academy/growth/route';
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
import {course,Icon,Scene,numerals,Progress,useProgress} from '../academy/common';
import {dailyStatus} from '../academy/studyClock';
import {useToday} from '../academy/useToday';
import {missions,nextMission} from '../academy/missions.js';
import {useLearning} from '../academy/useLearning';
import {useCurriculum} from '../academy/useCurriculum';
import Panorama from '../academy/Panorama';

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
  const {terms,quizzes,battles,trials,modules,project,engineer,challenge,orders,letters,drills,recaps,handoffs,clock}=useLearning();
  const today=useToday();
  const daily=dailyStatus(clock,today);
  const due=Object.values(clock.reviews).filter(r=>r.due<=today).length;
  const answers=[terms,quizzes,battles,trials,modules,project,engineer,challenge,orders,letters,drills,recaps,handoffs].filter(Boolean).flatMap(group=>Object.values(group));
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

function Trail({levels,next,count}){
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
        <Link to={course(l.id)} className={'trail-stop'+(next===l.id?' current':'')+(done?' done':'')}>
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

export default function Home(){
  const {levels,next,count,berth,started,recent}=useProgress();
  return <Layout title="问道书院 · 从零学强化学习" description="六个新手闯关实验，读懂 AI 如何在尝试中学习。沿 RL Infra 知识地图，探索强化学习、智能体训练和系统可靠性。">
    <Head><link rel="preload" href={river} as="image"/><link rel="preload" href={brush} as="font" type="font/woff2" crossOrigin="anonymous"/></Head>
    <main className="arl-home">
      <Welcome next={next} levels={levels}/>
      <Panorama {...{river,levels,next,count,berth,started,recent}}/>
      <HomeStory/>
      <div className="arl-wrap home-next"><MapLink/><JournalLink/><GrowthLink/></div>
      <Trail {...{levels,next,count}}/>
      <div className="arl-wrap course-paths home-paths">
        <MissionLink/>
        <ProjectLink/>
        <EngineerLink/>
        <ChallengeLink/>
        <Link to="/foundations/"><small>零基础 · 预备课</small><b>第一次读 Python，怎样看懂每一行？ <Icon name="arrow" size={18}/></b></Link>
        <Link to="/systems/"><small>系统实战 · 六节进阶课</small><b>四份代码补丁，怎样变成一次模型更新？ <Icon name="arrow" size={18}/></b></Link>
        <Link to="/infra/"><small>工程进阶 · 从单卡到集群</small><b>显存、通信与推理，先优化哪一项？ <Icon name="arrow" size={18}/></b></Link>
        <Link to="/docs/advanced/sandbox/#receipts"><small>独立排障 · 回执验收</small><b>交了八份，回执为什么多了？ <Icon name="arrow" size={18}/></b></Link>
        <Link to="/docs/labs/verl-reissue/"><small>可靠性实验 · 两版源码对照</small><b>采样中断，怎样少重跑两份答卷？ <Icon name="arrow" size={18}/></b></Link>
        <Link to="/library/"><small>视频与教材 · 中英文导读</small><b>带着一个问题，挑一堂公开课 <Icon name="arrow" size={18}/></b></Link>
      </div>
      <section className="home-read arl-wrap" aria-label="延伸阅读">
        <Link to="/practice/"><small>框架实践</small><b>带着问题读 11 个框架的源码</b><Icon name="arrow"/></Link>
        <Link to="/blog/"><small>技术博客</small><b>从训练计时到断点恢复，读三篇实验笔记</b><Icon name="arrow"/></Link>
      </section>
    </main>
  </Layout>;
}
