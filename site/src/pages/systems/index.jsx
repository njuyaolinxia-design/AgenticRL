import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Icon,Intro,pad} from '../../academy/common';
import {systems} from '../../academy/systems';
import {systemPath,stages} from '../../academy/path';

export default function Systems(){
  return <Layout title="RL Infra 系统实战" description="从一道修代码任务出发，跟踪四份补丁如何经过采样、验证、训练、发布与中断恢复。">
    <main className="system-page">
      <Intro title="系统实战" eyebrow="RL INFRA · 从算法到工程">同一道题交给模型做四次。跟着四份补丁，读代码、算耗时、查故障。</Intro>
      <div className="arl-wrap system-list">
        <div className="map-start"><strong>第一次读代码？</strong>　先到<Link to="/foundations/#python">工程预备课</Link>，跟着一条测试请求走三步。想看模型怎样更新，可以做<Link to="/crossing/">小船选路实验</Link>。每节先在浏览器动手，再用 Python 3.10 及以上版本的标准库复算。</div>
        <h2>跟着四份补丁学六步</h2>
        <ol className="sys-loop">{stages.map(([label],i)=><li key={label}><Link to={systemPath(i+1)}>{pad(i+1)} {label}</Link></li>)}</ol>
        <p>前三节跟踪样本如何来到训练端。第四节看哪些设备在工作、哪些在等待。第五节把新权重送回推理端，开始下一轮。第六节在这条路上插入一次中断，检查该从哪里继续。</p>
        <div className="course-paths"><Link to="/systems/2/#code"><small>第二节 · 组批</small><b>检查一批数据能否交给训练端 →</b></Link><Link to="/systems/4/#code"><small>第四节 · 上游真实日志</small><b>读两步 verl 计时，找出耗时大头 →</b></Link></div>
        <p className="arl-note">算例使用教学数据。第四节代码直接解析 verl 文档的两条日志，原文与复算步骤都在课内。</p>
        <div className="map-start"><strong>课后实操</strong>　第 3 到 6 节各有一份排障任务。先<Link to="/missions/">清掉队列积压</Link>，再<Link to="/missions/oom/">解决显存不足</Link>、<Link to="/missions/weights/">查旧模型</Link>、<Link to="/missions/recovery/">恢复中断的训练</Link>。都可以用手机完成。</div>
        <p>想亲手做一次训练？从<Link to="/missions/grpo/">简化版 GRPO</Link>看打分如何改变模型，再<Link to="/missions/verl/">改一处 verl 源码</Link>，最后<Link to="/missions/platform/">给整套训练平台分配显卡</Link>。再接一项<Link to="/projects/verl/">完整的 verl 实战</Link>，沿着<Link to="/engineer/">工程师路线</Link>练习值班和系统设计。</p>
        <div className="sys-index">{systems.map((s,i)=><div className="system-entry" key={s.id}>
          <Link to={systemPath(s.id)}>
            <span className="sys-count">{pad(s.id)}</span>
            <div><small>{stages[i][0]}</small><h3>{s.title}</h3><p>{s.summary}</p></div><Icon name="arrow"/>
          </Link>
          <div className="entry-tools">
            <Link to={systemPath(s.id)+'#lab'}><Icon name="experiment" size={16}/>{['标记模型动作','检查判卷人','调整队列速度','试着给系统加卡','切换双副本权重','模拟重启'][i]}</Link>
            <Link aria-label={'阅读第 '+s.id+' 节代码'} to={systemPath(s.id)+'#code'}>system{pad(s.id)}.py</Link>
          </div>
        </div>)}</div>
        <div className="arl-after"><Link to="/infra/">工程进阶路线 →</Link><Link to="/library/">选一堂配套视频课 →</Link><Link to="/practice/">对照框架实现 →</Link></div>
      </div>
    </main>
  </Layout>;
}
