import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Scene,Progress,Icon,useProgress,numerals,Intro,course} from '../../academy/common';
import {lessons} from '../../academy/lessons';
export default function Journey(){
 const {levels,next,count}=useProgress();
 return <Layout title="入门六关" description="从观察、动作和奖励，到评估学习结果。划船、过桥、判卷，亲手做六个小实验。">
  <main>
    <Intro title="入门六关" eyebrow="强化学习 · 从零开始">不用写代码。每关做一个实验、答对两道题，集齐六枚印章。</Intro>
    <div className="arl-wrap journey-body">
      <div className="trail-header"><Progress count={count}/><div className="trail-divider"/><Link className="arl-link" to={next?course(next):'/map/'}>{next?'前往第'+numerals[next]+'关':'探索知识地图'}<Icon name="arrow" size={18}/></Link></div>
      <ol className="journey-cards">{lessons.map(l=><li key={l.id}><Link to={course(l.id)}>
        <Scene id={l.id}/><div><small>第{numerals[l.id]}关 · {l.scene}</small><h2>{l.title}</h2>
        <p>{l.concept}</p><span>{['进入关卡','继续答题','已通关 · 回顾'][levels[l.id-1]]}<Icon name="arrow" size={16}/></span></div>
      </Link></li>)}</ol>
      <div className="arl-after">想先读一个生活中的例子？<Link to="/docs/start/intro/">从一道数学题看懂智能体训练 <Icon name="arrow" size={16}/></Link></div>
    </div>
  </main>
 </Layout>;
}
