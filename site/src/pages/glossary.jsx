import React,{useState,useEffect,useRef} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {Intro,Icon,numerals} from '../academy/common';
import {glossary,sections} from '../academy/glossary';
import '../components/Term.css';

const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s_·-]/g,'');
const searchable=Object.fromEntries(Object.values(glossary).map(t=>[t.id,
  [t.label,t.english,t.aliases,t.id,t.definition,t.example].map(normalize)]));

function Entry({term:t}){
  useBrokenLinks().collectAnchor(t.id);
  return <article className="lex-entry" id={t.id}>
    <h3><a href={'#'+t.id}>{t.label}</a> <span lang="en">{t.english}</span></h3>
    <p>{t.definition}</p>
    <p className="lex-example">{t.example}</p>
    <Link to={t.path}>{t.lesson} <Icon name="arrow" size={15}/></Link>
  </article>;
}

export default function Glossary(){
  const [search,setSearch]=useState('');
  const [group,setGroup]=useState('');
  const field=useRef(null);
  const query=normalize(search);
  const visible=sections.map(s=>group&&group!==s.title?[]:
    s.terms.filter(t=>searchable[t.id].some(value=>value.includes(query))));
  const count=visible.flat().length;
  function reset(){setGroup('');setSearch('');field.current?.focus();}
  useEffect(()=>{
    function follow(){
      const id=window.location.hash.slice(1);
      if(!Object.hasOwn(glossary,id))return;
      setGroup('');
      setSearch('');
      requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}));
    }
    follow();
    window.addEventListener('hashchange',follow);
    return ()=>window.removeEventListener('hashchange',follow);
  },[]);
  return <Layout title="术语词典" description="查强化学习、模型训练与推理中的常用词。每个词都有一句解释、一个例子和对应课程。">
    <main className="lex-page">
      <Intro title="术语词典" eyebrow="强化学习 · 工程入门">
        输入中文、英文或缩写，先看一个例子，再回到对应的课里试一试。
      </Intro>
      <div className="arl-wrap lex-body">
        <div className="lex-tools" role="search" aria-label="查术语">
          <label className="lex-search map-search"><Icon name="search"/>
            <input type="search" aria-label="搜索术语" ref={field} value={search}
              onChange={e=>{setSearch(e.target.value);setGroup('');}}
              placeholder="试试「回报」、GRPO 或 KV 缓存"/>
          </label>
          <div className="lex-filters" role="group" aria-label="按主题查看">
            <button type="button" aria-pressed={!group} onClick={()=>setGroup('')}>全部</button>
            {sections.map(s=><button key={s.title} type="button" aria-pressed={group===s.title}
              onClick={()=>setGroup(s.title)}>{s.title}</button>)}
          </div>
        </div>
        <div className="lex-status"><span role="status">{query||group?'找到':'共'} {count} 个词条</span>
          {(search||group)&&<button type="button" onClick={reset}>清除筛选</button>}
          <Link to="/map/">浏览知识地图 <Icon name="map" size={16}/></Link>
        </div>
        {count===0&&<p className="map-start">试试更短的关键词。想查「KV Cache 占多少显存」，可以只搜「KV」。</p>}
        {sections.map((s,i)=>visible[i].length>0&&<section key={s.title} className="lex-section">
          <h2><span>{numerals[i+1]}</span>{s.title}</h2>
          <div>{visible[i].map(t=><Entry key={t.id} term={t}/>)}</div>
        </section>)}
      </div>
    </main>
  </Layout>;
}
