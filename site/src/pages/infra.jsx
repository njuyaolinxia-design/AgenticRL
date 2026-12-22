import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Icon,Intro,pad} from '../academy/common';
import {tracks,advanced,advancedPath} from '../academy/tracks';
export default function Infra(){
 return <Layout title="工程进阶 · AI Infra 与 RL Infra" description="从显存估算到多卡验证，四段路线、十一节工程课。">
   <main className="system-page">
    <Intro title="工程进阶" eyebrow="AI INFRA · RL INFRA">从一张卡的容量算起，查清一轮训练慢在哪里，掉线后如何恢复。</Intro>
    <div className="arl-wrap system-list infra">
      <div className="map-start"><strong>准备好了吗？</strong>　能说清采样、判分和更新的区别就可以上手。初次写代码可从<Link to="/systems/1/#code">第一段 Python</Link> 开始。只想查一个术语，去<Link to="/map/">知识地图</Link>搜索。</div>
      <p>前几节用浏览器和纸笔做预算，再用 Python 复算。没有显卡也可以练习跟读源码、分析计时和恢复断点。标有「多卡」的验收需要另备环境。</p>
      <nav className="track-skip" aria-label="选择工程主题">{tracks.map((t,i)=><a key={t.title} href={'#track'+i}>{['硬件与推理','训练系统','算法与数值','生产实战'][i]}</a>)}</nav>
      {tracks.map((t,i)=><section key={t.title} id={'track'+i}>
        <h2>{t.title}</h2><p className="arl-note">学完试着{t.task}</p>
        <div className="sys-index">{t.chapters.map(ch=><Link key={ch[0]} to={advancedPath(ch[0])}>
          <span className="sys-count">{pad(advanced.indexOf(ch)+1)}</span>
          <div><h3>{ch[1]}</h3>
            <ul className="infra-terms" aria-label="本章关键词">
              {ch[2].split(' · ').map(term=><li key={term}>{term}</li>)}
            </ul>
          </div><Icon name="arrow"/>
        </Link>)}</div>
      </section>)}
      <div className="arl-after"><Link to="/practice/">比较 11 个框架的实现 →</Link><Link to="/docs/labs/verl-reissue/">验证一次恢复 →</Link></div>
    </div>
   </main>
 </Layout>;
}
