import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Icon,Intro,pad} from '../../academy/common';
import {systems} from '../../academy/systems';
import {systemPath,stages} from '../../academy/path';

export default function Systems(){
  return <Layout title="RL Infra 系统实战" description="从一道修代码任务出发，跟踪四份补丁如何经过采样、验证、训练、发布与中断恢复。">
    <main className="system-page">
      <Intro title="系统实战" eyebrow="RL INFRA · 从算法到工程">同一道修代码题，模型尝试四次。沿着四份补丁，看看一套训练系统如何运转。</Intro>
      <div className="arl-wrap system-list">
        <div className="map-start"><strong>学习建议</strong>　认识轨迹、奖励和估值就可以读下去。想先看它们怎样改变选择，花几分钟做一次 <Link to="/crossing/">小船选路实验</Link>。</div>
        <h2>先画一圈，再放大每一步</h2>
        <ol className="sys-loop">{['生成补丁','运行测试','交给训练端','更新参数','发布新版本'].map((item,i)=><li key={item}><Link to={systemPath(i+1)}>{item}</Link>{i<4&&<Icon name="arrow" size={16}/>}</li>)}</ol>
        <p>新版本再去做下一道题。训练系统的输出会改变下一批数据的来源。如果长答案总在测试时超时，模型收到的经验就可能偏向短答案。第六节会回到这一整圈，检查掉线后还能相信哪些记录。</p>
        <p className="arl-note">以下使用便于手算的教学数据。版本号、耗时和队列速度均为假设值，真实训练的日志练习在第四节末尾。</p>
        <div className="sys-index">{systems.map((s,i)=><Link key={s.id} to={systemPath(s.id)}>
          <span className="sys-count">{pad(s.id)}</span><div><small>{stages[i][0]}</small><h3>{s.title}</h3><p>{s.summary}</p></div><Icon name="arrow"/>
        </Link>)}</div>
        <div className="arl-after"><Link to="/library/">选一堂配套视频课 →</Link><Link to="/practice/">对照框架实现 →</Link></div>
      </div>
    </main>
  </Layout>;
}
