import React,{useState,useEffect} from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import Term from '../components/Term';
import {domains} from '../academy/domains';
import {stages,systemPath} from '../academy/path';
import {forModule,advancedPath} from '../academy/tracks';
import {systems} from '../academy/systems';
import {lessons} from '../academy/lessons';
import {Icon,Intro,pad,course,numerals,repo} from '../academy/common';

const flat=domains.flatMap(d=>d.modules);
const findTerms=(d,m)=>[d.title,d.question,m.title,pad(m.id),m.summary,...m.topics,m.practice,m.check,...forModule(m.id).flatMap(c=>c.slice(1,3))].join(' ').toLowerCase();
function LearnMore({m,open,onToggle,visit}){
  useBrokenLinks().collectAnchor('m'+m.id);
  const matches=lessons.filter(l=>l.modules.includes(m.id));
  const related=systems.filter(s=>s.modules.includes(m.id));
  return <div className={'map-node'+(open?' expanded':'')} id={'m'+m.id}>
    <h3><button onClick={onToggle} aria-expanded={open} aria-controls={'body'+m.id}>
      <span className="node-index">{pad(m.id)}</span><b>{m.title}</b><Icon name="chevron" size={18}/>
    </button></h3>
    <div className="map-detail" id={'body'+m.id} hidden={!open}>
      <p>{m.summary}</p>
      <ul>{m.topics.map(t=><li key={t}>{t}</li>)}</ul>
      {m.needs.length>0&&<div className="map-line"><strong>建议先读</strong>{m.needs.map(n=><a key={n} href={'#m'+n} onClick={()=>visit(n)}>{pad(n)} {flat[n-1].title}</a>)}</div>}
      <div className="map-exercise"><b>试一试</b><p>{m.practice}</p>
        <details key={String(open)}><summary>查看参考解答</summary><p>{m.check}</p></details>
      </div>
      {matches.length>0&&<div className="map-line"><strong>关联闯关</strong>{matches.map(l=><Link key={l.id} to={course(l.id)}>第{numerals[l.id]}关 · {l.scene}</Link>)}</div>}
      {related.length>0&&<div className="map-line"><strong>系统实战</strong>{related.map(s=><Link key={s.id} to={systemPath(s.id)}>{stages[s.id-1][0]} · {s.title}</Link>)}</div>}
      <div className="map-line"><strong>工程进阶</strong>{forModule(m.id).map(([slug,title])=><Link key={slug} to={advancedPath(slug)}>{title}</Link>)}</div>
      <div className="map-line"><strong>延伸阅读</strong>{m.links.map(a=>a.href.startsWith('/')?<Link key={a.href} to={a.href}>{a.label}</Link>:<a key={a.href} href={a.href} target="_blank" rel="noreferrer">{a.label} ↗</a>)}{m.id===22&&<Link to="/practice/">框架实践</Link>}</div>
    </div>
  </div>;
}
export default function MapPage(){
  const [term,search]=useState('');
  const [opened,setOpen]=useState([]);
  const [current,highlight]=useState(0);
  function visit(id){
    search('');
    setOpen(a=>a.includes(id)?a:[...a,id]);
    highlight(domains.findIndex(d=>d.modules.some(m=>m.id===id)));
    requestAnimationFrame(()=>document.getElementById('m'+id)?.scrollIntoView({block:'start'}));
  }
  useEffect(()=>{
    function sync(){
      const hash=window.location.hash;
      const id=Number(hash.slice(2));
      if(hash.startsWith('#m')&&flat[id-1])visit(id);
      if(hash.startsWith('#d')&&domains[id-1])highlight(id-1);
    }
    sync();window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[]);
  const query=term.trim().toLowerCase();
  const visible=domains.map(d=>d.modules.filter(m=>!query||findTerms(d,m).includes(query)));
  const ids=visible.flat().map(m=>m.id);
  const all=ids.every(n=>opened.includes(n));
  return <Layout title="RL Infra 知识地图" description="七个知识域和一篇框架实践，22 个知识模块。查找先修知识、术语解释、练习和入门课。">
    <main>
      <Intro title="知识地图" eyebrow="RL INFRA · 8 篇 / 22 个模块">跟着一条经验，从<Term id="agent">智能体</Term>第一次行动，走到训练、部署与故障恢复。 <Link to="/world/">去山河问道挑战八境 <Icon name="arrow" size={16}/></Link></Intro>
      <div className="arl-wrap map-shell">
        <aside className="map-nav">
          <div className="map-head">全篇索引</div>
          {domains.map((d,i)=><a key={i} href={'#d'+(i+1)} aria-current={i===current?'location':undefined} onClick={()=>{search('');highlight(i);requestAnimationFrame(()=>document.getElementById('d'+(i+1))?.scrollIntoView());}}><span>{numerals[i+1]}</span>{d.title}</a>)}
          <Link to="/progress/">修炼手记 · 查漏补缺 →</Link>
          <Link to="/infra/">工程进阶 · 预备课与 11 章 →</Link>
          <a className="map-source" href={repo+'/blob/main/RL_INFRA_ROADMAP.md'}>原始资料与论文 ↗</a>
        </aside>
        <div className="map-content">
          <div className="map-start"><strong>第一次来？</strong>先玩 <Link to="/journey/1/">第一关</Link>，或从 <a href="#m2" onClick={()=>visit(2)}>02 强化学习的语言</a> 开始。遇到生词可以查<Link to="/glossary/">术语词典</Link>。想把各模块连起来，跟一遍 <Link to="/systems/">四份补丁的训练过程</Link>，算硬件开销从<Link to="/docs/advanced/memory/">00 显存账本</Link>开始。</div>
          <div className="map-controls">
            <label className="map-search"><Icon name="search" size={18}/><input type="search" placeholder="搜索模块或知识点，如 PPO、沙箱" aria-label="搜索模块或知识点" value={term} onChange={e=>search(e.target.value)}/></label>
            {!!ids.length&&<button className="arl-link" onClick={()=>setOpen(all?[]:ids)}>{all?'全部收起':'全部展开'}</button>}
          </div>
          {query&&<div role="status" className="map-found">找到 {ids.length} 个模块 <button className="arl-link" onClick={()=>search('')}>清除搜索</button></div>}
          {domains.map((d,i)=>!visible[i].length?null:<section key={i} className="map-series" id={'d'+(i+1)}>
            <h2><span>第{numerals[i+1]}篇</span>{d.title}</h2>
            <p>{d.description}</p>
            {visible[i].map(m=><LearnMore key={m.id} m={m} open={opened.includes(m.id)} visit={visit}
              onToggle={()=>{highlight(i);setOpen(a=>a.includes(m.id)?a.filter(n=>n!==m.id):[...a,m.id]);}}/>)}
          </section>)}
        </div>
      </div>
    </main>
  </Layout>;
}
