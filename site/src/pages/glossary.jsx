import {useToday} from '../academy/useToday';
import StudyResult from '../academy/StudyResult';
import React,{useState,useEffect,useRef} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {useHistory,useLocation} from '@docusaurus/router';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {Dialog,Intro,Icon,numerals} from '../academy/common';
import {glossary,sections} from '../academy/glossary';
import {termQuestions} from '../academy/termQuestions';
import {recordAttempt} from '../academy/learning';
import {useLearning} from '../academy/useLearning';
import '../components/Term.css';

const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s_·-]/g,'');
const searchable=Object.fromEntries(Object.values(glossary).map(t=>[t.id,
  [t.label,t.english,t.aliases,t.id,t.definition,t.example].map(normalize)]));
const ids=Object.keys(glossary);

function Entry({term:t,score,start,due}){
  useBrokenLinks().collectAnchor(t.id);
  const action=due?'今日复习':score?(score.last?'已答对':'待复练'):'测一测';
  return <article className="lex-entry" id={t.id}>
    <header>
      <h3><a href={'#'+t.id}>{t.label}</a> <span lang="en">{t.english}</span></h3>
      <button type="button" className="lex-try" data-ok={score?.last} aria-haspopup="dialog"
        aria-label={action+' · '+t.label+'小测'} onClick={()=>start(t.id)}>
        <Icon name={score?(score.last?'check':'refresh'):'quiz'} size={16}/>{action}
      </button>
    </header>
    <p>{t.definition}</p>
    <p className="lex-example">{t.example}</p>
    <Link to={t.path}>{t.lesson} <Icon name="arrow" size={15}/></Link>
  </article>;
}

function Test({id,next,start,close,temporary}){
  const t=glossary[id], q=termQuestions[id];
  const [picked,pick]=useState(null);
  const answered=picked!==null, ok=picked===q.correct;
  const heading=useRef(null);
  function answer(i){
    if(answered)return;
    pick(i);
    recordAttempt('term',id,i===q.correct,{choice:i});
  }
  return <Dialog title={t.label+'小测'} onClose={close}>
    <div className="lex-test">
      <h2 tabIndex={-1} ref={heading}>术语小测 · {t.label}</h2>
      <p id="lex-prompt">{q.prompt}</p>
      <div className="lex-options" role="group" aria-labelledby="lex-prompt">{q.choices.map((text,i)=>
        <button type="button" key={i} disabled={answered} aria-pressed={picked===i}
          data-ok={answered&&(picked===i||q.correct===i)?q.correct===i:undefined} onClick={()=>answer(i)}>
          <b>{'ABC'[i]}</b><span>{answered&&q.correct===i?'正确 · ':picked===i?'你选了 · ':''}{text}</span>
        </button>)}</div>
      <div role="status">{answered&&<p data-ok={ok}>
        <strong>{ok?'答对了。':'应选 '+'ABC'[q.correct]+'。'}</strong>{q.reason}
      </p>}</div>
      {answered&&<StudyResult item={'terms.'+id}/>}
      {answered&&<div className="lex-actions">
        {!ok?<button type="button" className="arl-btn" onClick={()=>{pick(null);heading.current?.focus();}}>再试一次</button>
          :next?<button type="button" className="arl-btn" onClick={()=>start(next)}>下一词 · {glossary[next].label}</button>
          :<button type="button" className="arl-btn" onClick={close}>回到词典</button>}
        <Link to="/progress/">修炼手记 <Icon name="arrow" size={16}/></Link>
        {!ok&&<Link to={'/tutor/?focus=terms.'+id}>问问师父 →</Link>}
        {!ok&&<Link to={t.path}>{t.lesson} <Icon name="arrow" size={16}/></Link>}
      </div>}
      {temporary&&<small>浏览器无法保存本地记录，刷新后本次答题记录可能丢失。</small>}
    </div>
  </Dialog>;
}

export default function Glossary(){
  const [search,setSearch]=useState('');
  const [group,setGroup]=useState('');
  const [test,start]=useState('');
  const {terms,temporary,clock}=useLearning();
  const day=useToday();
  const {pathname,search:params,hash}=useLocation();
  const history=useHistory();
  const direct=new URLSearchParams(params).get('test');
  const field=useRef(null);
  const destination=useRef('');
  const query=normalize(search);
  const visible=sections.map(s=>group&&group!==s.title?[]:
    s.terms.filter(t=>searchable[t.id].some(value=>value.includes(query))));
  const count=visible.flat().length;
  const mastered=ids.filter(id=>terms[id]?.last).length;
  const weak=ids.filter(id=>terms[id]?.last===false);
  const dueDay=id=>clock.reviews['terms.'+id]?.due;
  const due=ids.filter(id=>terms[id]?.last&&dueDay(id)<=day).sort((a,b)=>dueDay(a)-dueDay(b));
  const unseen=ids.filter(id=>!terms[id]);
  const pending=weak.concat(due,unseen);
  // Stay within the current search or topic when advancing to another word.
  const next=pending.find(id=>id!==test&&visible.some(list=>list.includes(glossary[id])));
  function reset(){setGroup('');setSearch('');field.current?.focus();}
  function close(){
    start('');
    if(direct){
      const remaining=new URLSearchParams(params);
      remaining.delete('test');
      history.replace({pathname,search:remaining.toString(),hash:'#'+test});
    }
  }
  useEffect(()=>{
    const id=Object.hasOwn(glossary,direct)?direct:hash.slice(1);
    if(!Object.hasOwn(glossary,id))return;
    destination.current=id;
    setGroup('');
    setSearch('');
    if(id===direct)start(id);
  },[direct,hash]);
  // Wait for React to restore the target entry after clearing a filter.
  useEffect(()=>{
    if(group||search||!destination.current)return;
    document.getElementById(destination.current)?.scrollIntoView({block:'start'});
    destination.current='';
  },[direct,hash,group,search]);
  return <Layout title="术语词典" description="查强化学习、模型训练与推理中的常用词。每个词都有一句解释、一个例子和对应课程。">
    <main className="lex-page">
      <Intro title="术语词典" eyebrow="强化学习 · 工程入门">
        查中文、英文或缩写。读完例子，做一道小测，看看换个场景还能不能认出来。
      </Intro>
      <div className="arl-wrap lex-body">
        <section className="lex-training" aria-label="术语小测">
          <div><strong>术语小测　{mastered} / {ids.length} 已答对</strong>
            <span>待复练 {weak.length} 个 · 到期 {due.length} 个 · 未测 {unseen.length} 个</span>
          </div>
          {pending.length>0&&<button type="button" className="arl-btn" aria-haspopup="dialog"
            onClick={()=>{setGroup('');setSearch('');start(pending[0]);}}>{weak.length?'复练':due.length?'复习':'试试'} · {glossary[pending[0]].label}</button>}
          <Link to="/progress/">修炼手记 <Icon name="arrow" size={16}/></Link>
        </section>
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
          <div>{visible[i].map(t=><Entry key={t.id} term={t} score={terms[t.id]} due={due.includes(t.id)} start={start}/>)}</div>
        </section>)}
      </div>
      {test&&<Test key={test} {...{id:test,next,start,close,temporary}}/>}
    </main>
  </Layout>;
}
