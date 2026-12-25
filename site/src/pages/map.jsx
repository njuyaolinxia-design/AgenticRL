import React,{useState,useEffect} from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {useHistory,useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import TrainingLoop from '../academy/TrainingLoop';
import {StudyMap,Planner,ModuleTest} from '../academy/StudyMap';
import {useCurriculum} from '../academy/useCurriculum';
import {modules as flat,stationOf,routeTo,concept,prerequisites} from '../academy/curriculum';
import {domains} from '../academy/domains';
import {stages,systemPath} from '../academy/path';
import {forModule,advancedPath} from '../academy/tracks';
import {systems} from '../academy/systems';
import {lessons} from '../academy/lessons';
import {Icon,pad,course,numerals,repo} from '../academy/common';


const findTerms=(d,m)=>[stationOf(m.id).label,stationOf(m.id).goal,d.title,d.question,m.title,pad(m.id),m.summary,...m.topics,m.practice,m.check,...forModule(m.id).flatMap(c=>c.slice(1,3))].join(' ').toLowerCase();
function LearnMore({m,open,onToggle,visit,plan,path}){
  const area=plan.items.find(a=>a.modules.includes(m.id));
  const record=plan.saved.modules?.['m'+m.id];
  const later=flat.filter(x=>x.needs.includes(m.id));
  const matches=lessons.filter(l=>l.modules.includes(m.id));
  const related=systems.filter(s=>s.modules.includes(m.id));
  return <div className={'map-node'+(open?' expanded':'')} id={'m'+m.id}>
    <h3><button onClick={onToggle} aria-expanded={open} aria-controls={'body'+m.id}>
      <span className="node-index">{pad(m.id)}</span><b>{m.title}</b><small className="sm-tag" data-ok={record?.last}>{!record?'未测':record.last?'答对':'订正'}</small><Icon name="chevron" size={18}/>
    </button></h3>
    <div className="map-detail" id={'body'+m.id} hidden={!open}>
      <div className="sm-between sm-origin">
        <Link to={routeTo(area.id)+'#steps'}><Icon name="map" size={16}/> {area.place} · {area.label}</Link>
        <a href={'#test'+m.id} onClick={()=>visit(m.id,true)}>直接自测 ↓</a>
      </div>
      <p>{m.summary}</p>
      <ul>{m.topics.map(t=><li key={t}>{t}</li>)}</ul>
      {m.needs.length>0&&<div className="map-line"><strong>建议先读</strong>{m.needs.map(n=><a key={n} href={'#m'+n} onClick={()=>visit(n)}>{pad(n)} {concept(n).title}</a>)}</div>}
      <div className="map-exercise"><b>试一试</b><p>{m.practice}</p>
        <details key={String(open)}><summary>查看参考解答</summary><p>{m.check}</p></details>
      </div>
      {open&&<ModuleTest id={m.id} {...{record,visit,area,path}} checks={plan.checks}/>}
      {later.length>0&&<div className="map-line"><strong>学完可接</strong>{later.map(n=><a key={n.id} href={'#m'+n.id} onClick={()=>visit(n.id)}>{pad(n.id)} {n.title}</a>)}</div>}
      {matches.length>0&&<div className="map-line"><strong>关联闯关</strong>{matches.map(l=><Link key={l.id} to={course(l.id)}>第{numerals[l.id]}关 · {l.scene}</Link>)}</div>}
      {related.length>0&&<div className="map-line"><strong>系统实战</strong>{related.map(s=><Link key={s.id} to={systemPath(s.id)}>{stages[s.id-1][0]} · {s.title}</Link>)}</div>}
      <div className="map-line"><strong>工程进阶</strong>{forModule(m.id).map(([slug,title])=><Link key={slug} to={advancedPath(slug)}>{title}</Link>)}</div>
      <div className="map-line"><strong>延伸阅读</strong>{m.links.map(a=>a.href.startsWith('/')?<Link key={a.href} to={a.href}>{a.label}</Link>:<a key={a.href} href={a.href} target="_blank" rel="noreferrer">{a.label} ↗</a>)}{m.id===22&&<Link to="/practice/">框架实践</Link>}</div>
    </div>
  </div>;
}
export default function MapPage(){
  const plan=useCurriculum();
  const [target,setTarget]=useState(0);
  const path=target?[...prerequisites(target),target]:[];
  const anchors=useBrokenLinks();
  for(const id of ['route','steps','loop','planner','catalog',...flat.flatMap(m=>['m'+m.id,'test'+m.id]),...domains.map((_,i)=>'d'+(i+1))])anchors.collectAnchor(id);
  const browser=useIsBrowser();
  const history=useHistory();
  const {pathname,search:params,hash}=useLocation();
  const requested=browser?new URLSearchParams(params).get('realm'):null;
  const [term,search]=useState('');
  const [filter,changeFilter]=useState('all');
  const [opened,setOpen]=useState([]);
  const [current,highlight]=useState(0);
  const [focus,setFocus]=useState(null);
  const area=plan.items.find(item=>item.id===(focus||requested))||plan.recommended||plan.items.at(-1);
  function select(id,back=false){
    setFocus(null);
    history.replace({pathname,search:'?realm='+id,hash:back?'#route':''});
    if(back)scroll('route');
  }
  // A hash target inside a closed module doesn't exist until React commits.
  const [destination,requestJump]=useState(null);
  function scroll(id){requestJump({id});}
  useEffect(()=>{
    if(!destination)return;
    const frame=requestAnimationFrame(()=>{
      const target=document.getElementById(destination.id);
      target?.scrollIntoView({block:'start',behavior:'instant'});
    });
    return ()=>cancelAnimationFrame(frame);
  },[destination]);
  function clear(){search('');changeFilter('all');}
  function visit(id,test=false){
    clear();
    setOpen(a=>a.includes(id)?a:[...a,id]);
    setFocus(stationOf(id).id);
    highlight(domains.findIndex(d=>d.modules.some(m=>m.id===id)));
    scroll((test?'test':'m')+id);
  }
  function domain(i){clear();highlight(i);scroll('d'+(i+1));}
  useEffect(()=>{
    function sync(){
      const found=/^#(test|m|d)([1-9][0-9]?)$/.exec(window.location.hash);
      if(!found){
        if(['#steps','#route',''].includes(window.location.hash))setFocus(null);
        return;
      }
      const id=Number(found[2]);
      if(found[1]==='d'){if(domains[id-1])domain(id-1);}
      else if(concept(id))visit(id,found[1]==='test');
    }
    sync();window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[hash,params]);
  const query=term.trim().toLowerCase();
  const result=m=>plan.checks[m.id].retry?'retry':plan.checks[m.id].done?'done':'new';
  const matches=m=>!query||findTerms(domains.find(d=>d.modules.includes(m)),m).includes(query)||
    plan.items.some(a=>a.modules.includes(m.id)&&[a.place,...a.region.frameworks,...a.steps.map(x=>x.title)].join(' ').toLowerCase().includes(query));
  const visible=domains.map(d=>d.modules.filter(m=>matches(m)&&(filter==='all'||filter===result(m)||opened.includes(m.id))));
  const ids=visible.flat().map(m=>m.id);
  const all=ids.every(n=>opened.includes(n));
  return <Layout title="RL Infra 知识地图" description="从一次尝试到搭建训练平台。八境学习路线、22 个知识模块、自测与先修查询。">
    <main className="sm-page">
      <StudyMap {...{area,plan,select}}/>
      <TrainingLoop visit={visit}/>
      <Planner checks={plan.checks} visit={visit} target={target} set={setTarget} route={path}/>
      <div className="arl-wrap map-shell" id="catalog">
        <aside className="map-nav">
          <Link className="map-head" to={routeTo(area.id)+'#route'}>返回八境地图 ↑</Link>
          {domains.map((d,i)=><a key={i} href={'#d'+(i+1)} aria-current={i===current?'location':undefined} onClick={()=>domain(i)}><span>{numerals[i+1]}</span>{d.title}</a>)}
          <Link to="/progress/">修炼手记 · 查漏补缺 →</Link>
          <Link to="/infra/">工程进阶 · 预备课与 11 章 →</Link>
          <a className="map-source" href={repo+'/blob/main/references/RL_INFRA_ROADMAP.md'}>原始资料与论文 ↗</a>
        </aside>
        <div className="map-content">
          <h2>知识目录 · 22 个模块</h2>
          <p>这里按主题编排。点开知识点，读例子、做自测，也可以查<Link to="/glossary/">术语词典</Link>。</p>
          <div className="sm-filters" role="group" aria-label="按自测结果筛选">
            {Object.entries({all:'全部',new:'未测',retry:'待订正',done:'答对'}).map(([id,label])=>
              <button key={id} data-filter={id} aria-pressed={filter===id} onClick={()=>{setOpen([]);changeFilter(id);}}>
                {label} {flat.filter(m=>matches(m)&&(id==='all'||result(m)===id)).length}
              </button>)}
          </div>
          <div className="map-controls">
            <label className="map-search"><Icon name="search" size={18}/><input type="search" placeholder="搜知识点、境地或框架" aria-label="搜索模块或知识点" value={term} onChange={e=>search(e.target.value)}/></label>
            {!!ids.length&&<button className="arl-link" onClick={()=>setOpen(all?[]:ids)}>{all?'全部收起':'全部展开'}</button>}
          </div>
          {(query||!ids.length)&&<div role="status" className="map-found">找到 {ids.length} 个模块 <button className="arl-link" onClick={clear}>清除筛选</button></div>}
          {domains.map((d,i)=>!visible[i].length?null:<section key={i} className="map-series" id={'d'+(i+1)}>
            <h2><span>第{numerals[i+1]}篇</span>{d.title}</h2>
            <p>{d.description}</p>
            {visible[i].map(m=><LearnMore key={m.id} m={m} plan={plan} open={opened.includes(m.id)} visit={visit} path={path}
              onToggle={()=>{highlight(i);setOpen(a=>a.includes(m.id)?a.filter(n=>n!==m.id):[...a,m.id]);}}/>)}
          </section>)}
        </div>
      </div>
    </main>
  </Layout>;
}
