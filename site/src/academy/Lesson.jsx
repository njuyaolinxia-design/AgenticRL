import React,{useEffect,useState,useRef} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Scene,Progress,Icon,useProgress,numerals,course,Stamps,pad} from './common';
import {lessons} from './lessons';
import {domains} from './domains';
import Experiment from './Experiments';

const modules=domains.flatMap(d=>d.modules);
function Quiz({lesson:l}){
 const {levels,earn,count,next,volatile}=useProgress();
 const saved=levels[l.id-1];
 const [step,setStep]=useState(null);
 const [selected,select]=useState(null);
 const [album,showAlbum]=useState(false);
 const title=useRef();
 const i=step??(saved===1?1:0);
 const q=l.questions[i];
 const picked=selected!==null;
 const passed=picked&&q.correct===selected;
 const finish=passed&&i===1;
 const jump=l.id<6&&levels[l.id]!==2?l.id+1:next;
 useEffect(()=>{
   if(saved===0){setStep(null);select(null);}
 },[saved]);
 function start(n) {
   select(null);setStep(n);title.current?.focus();
 }
 function answer(n){
   if(passed)return;
   setStep(i);select(n);
   if(n===q.correct) earn(l.id,i+1);
 }
 return <section className="learn-block quiz-block" id="quiz">
   <div className="learn-heading"><h2 tabIndex={-1} ref={title}><Icon name="quiz"/>答题闯关</h2><span>第 {i+1} / 2 题</span></div>
   {saved===2&&!finish&&<div className="quiz-known"><Icon name="check" size={17}/>这关已获得印章。可以重新练习，印章会保留。</div>}
   <h3>{q.prompt}</h3>
   <div className="quiz-answers">{q.choices.map((o,n)=>
     <button key={n} type="button" disabled={passed} aria-pressed={n===selected} onClick={()=>answer(n)} className={n===selected?(passed?'right':'wrong'):''}>
       <b>{'ABC'[n]}</b><span>{o.text}</span>{n===selected&&<Icon name={passed?'check':'close'}/>}
     </button>)}</div>
   <div role="status" aria-live="polite">{picked&&<div className={'quiz-result '+(passed?'right':'wrong')}>
     <strong>{passed?'答对了！':'再想一想。'}</strong>{q.choices[selected].reason}{!passed&&' 换个选项试试。'}</div>}</div>
   {passed&&!finish&&<button className="arl-btn" onClick={()=>start(1)}>下一题<Icon name="arrow"/></button>}
   {finish&&<section className="quiz-earned">
     <span className="arl-stamp earned">{l.scene}印</span>
     <div><h3>{count===6?'六关已通！':'第'+numerals[l.id]+'关通过'}</h3><p>{count===6?'六枚印章已集齐。接下来，去知识地图探索完整的训练系统。':l.takeaway}</p></div>
     <div className="quiz-links"><Link className="arl-btn" to={jump?course(jump):'/map/'}>{jump?'前往第'+numerals[jump]+'关':'探索知识地图'}<Icon name="arrow"/></Link>
       <button className="arl-link" onClick={()=>showAlbum(true)}>我的印谱</button>
       <button className="arl-link" onClick={()=>start(0)}>再练一次</button></div>
   </section>}
   {!picked&&i===1&&<button className="arl-link" onClick={()=>start(0)}>回看第一题</button>}
   {volatile&&<p className="arl-note">浏览器无法写入本地存储。仍可继续闯关，刷新后进度可能丢失。</p>}
   {album&&<Stamps onClose={()=>showAlbum(false)}/>}
 </section>;
}

function StudyNav({id}){
 const {levels,count}=useProgress();
 return <aside className="study-nav" aria-label="六关进度">
   <Link to="/journey/" className="arl-link"><Icon name="back" size={17}/>入门六关</Link>
   <Progress count={count}/>
   <ol>{lessons.map(l=><li key={l.id}>
     <Link to={course(l.id)} aria-current={l.id===id?'page':undefined}><span>{levels[l.id-1]===2?<Icon name="check" size={16}/>:numerals[l.id]}</span>{l.scene}</Link>
   </li>)}</ol>
   <Link to="/map/" className="arl-link"><Icon name="map" size={16}/>知识地图</Link>
 </aside>;
}
export default function Lesson({id}){
 const l=lessons[id-1];
 return <Layout title={'第'+numerals[id]+'关 · '+l.title} description={l.intro+' '+l.takeaway}>
   <main className="study-shell arl-wrap">
     <StudyNav id={id}/>
     <div className="study-page" key={id}>
       <header className="lesson-head">
         <div><div className="arl-kicker">第{numerals[id]}关 · {l.scene}</div><h1>{l.title}</h1><p>{l.concept}</p></div>
         <Scene id={id}/>
       </header>
       <div className="lesson-anchors"><a href="#story">读故事</a><a href="#lab">做实验</a><a href="#quiz">去答题</a></div>
       <section className="learn-block" id="story">
         <p className="story-intro">{l.intro}</p>
         {l.paragraphs.map((p,n)=><p key={n}>{p}</p>)}
       </section>
       <section className="learn-block lab-block" id="lab">
         <div className="learn-heading"><h2><Icon name="experiment"/>互动实验</h2></div>
         <Experiment id={id}/>
       </section>
       <section className="bridge-note"><h3>换成编程智能体呢？</h3><p>{l.relate}</p></section>
       <Quiz lesson={l}/>
       <div className="lesson-refs"><b>在知识地图中继续读</b>{l.modules.map(n=><Link key={n} to={'/map/#m'+n}>{pad(n)} {modules[n-1].title}</Link>)}</div>
       <div className="lesson-foot">
         <Link to={id===1?'/journey/':course(id-1)}><Icon name="back" size={18}/>{id===1?'课程目录':'上一课'}</Link>
         <Link to={id===6?'/practice/':course(id+1)}>{id===6?'进入框架实践':'阅读下一课'}<Icon name="arrow" size={18}/></Link>
       </div>
     </div>
   </main>
 </Layout>;
}
