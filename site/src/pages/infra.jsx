import ChallengeLink from '../academy/challenge/ChallengeLink';
import EngineerLink from '../academy/engineer/EngineerLink';
import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import Term from '../components/Term';
import {Icon,Intro,pad} from '../academy/common';
import {tracks,advanced,advancedPath} from '../academy/tracks';
export default function Infra(){
 return <Layout title="工程进阶 · AI Infra 与 RL Infra" description="从显存估算到多卡验证，一节预备课和十一节工程课。">
   <main className="system-page">
    <Intro title="工程进阶" eyebrow="AI INFRA · RL INFRA">从一张卡的<Term id="vram">显存</Term>算起，查清一轮<Term id="training">训练</Term>慢在哪里，掉线后如何恢复。</Intro>
    <div className="arl-wrap system-list infra">
      <div className="map-start"><strong>第一次算显存？</strong>　先翻开<Link to="/docs/advanced/memory/">00 显存账本</Link>，试试同一张卡为什么能写答案，却不一定能训练。会算了就接<Link to="/missions/oom/">显存不足的排障任务</Link>，或从第 01 章开始。碰到生词，可悬停或点按带虚线的词，也可以查<Link to="/glossary/">术语词典</Link>。</div>
      <p><Link to="/foundations/">工程预备课</Link>可以先练习读 Python、算概率比、给数组分块。没有显卡也可以练习跟读源码、分析计时和恢复断点。标有「多卡」的验收需要另备环境。</p>
      <EngineerLink/>
      <ChallengeLink/>
      <nav className="track-skip" aria-label="选择工程主题">{tracks.map((t,i)=><a key={t.title} href={'#track'+i}>{['硬件与推理','训练系统','算法与数值','生产实战'][i]}</a>)}</nav>
      {tracks.map((t,i)=><section key={t.title} id={'track'+i}>
        <h2>{t.title}</h2><p className="arl-note">学完试着{t.task}</p>
        <div className="sys-index">{t.chapters.map(ch=><Link key={ch[0]} to={advancedPath(ch[0])}>
          <span className="sys-count">{pad(advanced.indexOf(ch))}</span>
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
