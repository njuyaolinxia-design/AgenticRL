import React from 'react';
import '../../academy/FirstLesson.css';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Scene,Progress,Icon,useProgress,numerals,Intro,resumeCourse} from '../../academy/common';
import {roomPath} from '../../academy/roomRoute';
import {lessons} from '../../academy/lessons';
export default function Journey(){
 const {levels,next,count}=useProgress();
 return <Layout title="入门六关" description="从观察、动作和奖励，到评估学习结果。划船、过桥、判卷，亲手做六个小实验。">
  <main>
    <Intro title="入门六关" eyebrow="强化学习 · 从零开始">从问津渡开始，每课先读讲解和例子，再做实验，答对两题点灯。六课都不用写代码。</Intro>
    <div className="arl-wrap journey-body">
      <div className="trail-header"><Progress count={count}/><div className="trail-divider"/><Link className="arl-link" to={next?resumeCourse(next,levels):roomPath('ferry','lab')}>{next?(levels[next-1]===1?'继续第':'前往第')+numerals[next]+'关':'回问津渡做实验'}<Icon name="arrow" size={18}/></Link></div>
      <div className="course-guide">
        <p><b>初次学习</b>　前两关读记录，第三、四关亲手更新估值，最后两关查错分和评估偏差。实验可重来，错题能订正。</p>
        <Link to="/library/">按章节选视频与教材 <Icon name="arrow" size={16}/></Link>
      </div>
      <ol className="journey-cards">{lessons.map(l=><li key={l.id}><Link to={resumeCourse(l.id,levels)}>
        <Scene id={l.id}/><div><small>第{numerals[l.id]}关 · {l.scene}</small><h2>{l.title}</h2>
        <p>{l.concept}</p><span>{['进入关卡','继续答题','已通关 · 回顾'][levels[l.id-1]]}<Icon name="arrow" size={16}/></span></div>
      </Link></li>)}</ol>
      <details className="focus-extra">
        <summary>学有余力 · 延伸资料</summary>
        <div className="course-paths"><Link to="/crossing/"><small>第四关加练 · 可下载 Python 示例</small><b>练六趟，小船会换一条路吗？ →</b></Link><Link to="/systems/"><small>系统实战</small><b>从四份补丁看完一轮训练 →</b></Link></div>
        <div className="arl-after">想先读一个生活中的例子？<Link to="/docs/start/intro/">从一道数学题看懂智能体训练 <Icon name="arrow" size={16}/></Link></div>
      </details>
    </div>
  </main>
 </Layout>;
}
