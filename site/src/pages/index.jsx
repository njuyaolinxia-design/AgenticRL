import React,{useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import brush from '../../static/img/brush.woff2';
import river from '../../static/img/river.jpg';
import Head from '@docusaurus/Head';
import {lessons} from '../academy/lessons';
import {course,Icon,Scene,numerals,Progress,useProgress} from '../academy/common';
import Voyage from '../academy/BoatTour';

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

export default function Home(){
  const {levels,next,count}=useProgress();
  const [sail,setSail]=useState(false);
  return <Layout title="问道书院 · 从零学强化学习" description="六个新手闯关实验，读懂 AI 如何在尝试中学习。沿 RL Infra 知识地图，探索强化学习、智能体训练和系统可靠性。">
    <Head><link rel="preload" href={river} as="image"/><link rel="preload" href={brush} as="font" type="font/woff2" crossOrigin="anonymous"/></Head>
    <main className="arl-home">
      <section className="arl-hero">
        <img src={river} className="river-view" alt="翠峰映在江上，红篷小舟从石桥驶向山间书院" fetchPriority="high"/>
        <div className="arl-mist" aria-hidden="true"/>
        <div className="wind" aria-hidden="true">{Array.from({length:14},(_,i)=><i key={i} style={{left:(38+(i*37)%68)+'%',animationDelay:-i*3.1+'s',animationDuration:12+(i*7)%9+'s'}}/>)}</div>
        <div className="arl-wrap hero-position">
          <div className="hero-content">
            <div className="arl-kicker">RL INFRA <em/> 强化学习基础设施</div>
            <h1 className="arl-brush">问道书院<span className="hero-mark" aria-hidden="true">入门</span></h1>
            <p>从一叶小舟开始，读懂 AI 如何在尝试中学习。</p>
            <div className="hero-actions">
              <Link className="arl-btn" to={next?course(next):'/journey/'}>{!next?'回顾六关':levels.some(Boolean)?'继续闯关':'开始闯关'}<Icon name="arrow" size={21}/></Link>
              <Link className="arl-btn alt" to="/map/"><Icon name="map" size={19}/>知识地图</Link>
            </div>
          </div>
        </div>
        <button className="sail-launch" onClick={()=>setSail(true)}><Icon name="cube" size={19}/>3D 游览</button>
      </section>
      <Trail {...{levels,next,count}}/>
      <div className="arl-wrap course-paths home-paths">
        <Link to="/systems/"><small>系统实战 · 六节进阶课</small><b>四份代码补丁，怎样变成一次模型更新？ <Icon name="arrow" size={18}/></b></Link>
        <Link to="/infra/"><small>工程进阶 · 从单卡到集群</small><b>显存、通信与推理，先优化哪一项？ <Icon name="arrow" size={18}/></b></Link>
        <Link to="/docs/labs/verl-reissue/"><small>可靠性实验 · 两版源码对照</small><b>采样中断，怎样少重跑两份答卷？ <Icon name="arrow" size={18}/></b></Link>
        <Link to="/library/"><small>视频与教材 · 中英文导读</small><b>带着一个问题，挑一堂公开课 <Icon name="arrow" size={18}/></b></Link>
      </div>
      <section className="home-read arl-wrap" aria-label="延伸阅读">
        <Link to="/practice/"><small>框架实践</small><b>带着问题读 11 个框架的源码</b><Icon name="arrow"/></Link>
        <Link to="/blog/"><small>技术博客</small><b>从训练计时到断点恢复，读三篇实验笔记</b><Icon name="arrow"/></Link>
      </section>
    </main>
    {sail&&<Voyage initial={next||1} onClose={()=>setSail(false)}/>}
  </Layout>;
}
