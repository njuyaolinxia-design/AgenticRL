import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Scene,pad,Icon} from './common';
import {Worked,Pause,Further} from './StudyTools';
import {systems} from './systems';
import {stages,systemPath} from './path';
import {domains} from './domains';
import PolicyLab from './PolicyLab';
import QueueLab from './QueueLab';
import Recover from '../components/Recover';

const modules=domains.flatMap(d=>d.modules);
const nextActions=[
  ['/docs/start/intro/','跟着一次计算器调用拆轨迹'],
  ['/journey/5/#lab','亲手模拟一次评分超时'],
  ['/map/#m15','换一组版本号，判断样本能不能用'],
  ['/docs/frameworks/verl/intro/','读一行真实的 verl 训练计时'],
  ['/map/#m14','拿两个副本练习版本路由'],
  ['/docs/labs/verl-reissue/','对照两个版本的恢复源码'],
];
export default function SystemLesson({id}){
  const s=systems[id-1], action=nextActions[id-1];
  return <Layout title={s.title+' · 系统实战'} description={s.summary}>
    <main className="study-shell arl-wrap">
      <aside className="study-nav" aria-label="系统实战目录">
        <Link to="/systems/" className="arl-link"><Icon name="back" size={17}/>系统实战</Link>
        <ol>{stages.map(([label],i)=><li key={i}><Link to={systemPath(i+1)} aria-current={i+1===id?'page':undefined}><span>{pad(i+1)}</span>{label}</Link></li>)}</ol>
        <Link to="/library/" className="arl-link"><Icon name="book" size={16}/>视频与教材</Link>
      </aside>
      <article className="study-page" key={id}>
        <header className="lesson-head"><div><div className="arl-kicker">系统实战 · {pad(id)} / 06</div><h1>{s.title}</h1><p>{s.summary}</p></div><Scene id={id}/></header>
        <div className="chapter-nav"><a href="#case">拆例子</a>{[2,3,6].includes(id)&&<a href="#lab">做实验</a>}<a href="#diagnose">自测</a><a href="#further">选读</a></div>
        <section className="study-copy">
          {s.sections.map((v,i)=><React.Fragment key={v.title}><h2>{v.title}</h2><p>{v.body}</p>{i===1&&<div id="case"><Worked example={s.example}/></div>}</React.Fragment>)}
        </section>
        {id===2&&<div id="lab"><PolicyLab/></div>}
        {id===3&&<div id="lab"><QueueLab/></div>}
        {id===6&&<section id="lab"><h2>把故障放到 verl 的补发环节</h2><p>以下用另一组四个会话单独演示。恢复后有几份能复用，取决于完成标记。切换开关，对照两次结果。</p><Recover/></section>}
        <div className="field-note"><Link to={action[0]}>{action[1]} →</Link></div>
        <section id="diagnose" className="chapter-diagnose"><h2>你来判断</h2><p>先用自己的话说出原因，再展开核对。</p><Pause item={s.pitfall}/><Pause item={s.transfer} kind="换个条件"/></section>
        <div id="further"><Further refs={s.refs}/></div>
        <div className="lesson-refs"><b>知识地图</b>{s.modules.map(n=><Link key={n} to={'/map/#m'+n}>{pad(n)} {modules[n-1].title}</Link>)}</div>
        <nav className="lesson-foot">
          <Link to={id===1?'/systems/':systemPath(id-1)}><Icon name="back" size={18}/>{id===1?'实战目录':'上一节'}</Link>
          <Link to={id===6?'/practice/':systemPath(id+1)}>{id===6?'框架实践':stages[id][0]}<Icon name="arrow" size={18}/></Link>
        </nav>
      </article>
    </main>
  </Layout>;
}
