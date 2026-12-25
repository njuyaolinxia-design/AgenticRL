import StudyResult from './StudyResult';
import {roomPath} from './roomRoute';
import GlossaryDrawer from './GlossaryDrawer';
import React,{useEffect,useState,useRef} from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import explainSections from '../components/explainSections';
import {useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {recordAttempt} from './learning';
import {useLearning} from './useLearning';
import LayoutProvider from '@theme/Layout/Provider';
import {PageMetadata,SkipToContentFallbackId} from '@docusaurus/theme-common';
import SkipToContent from '@theme/SkipToContent';
import Link from '@docusaurus/Link';
import {Scene,Icon,useProgress,numerals,resumeCourse} from './common';
import {lessons} from './lessons';
import {basics} from './basics';
import {reliability} from './reliability';
import {Worked,Pause,Further} from './StudyTools';
import {lessonToSystem,stages,systemPath} from './path';
import Experiment from './Experiments';
import {LanternArtwork} from './RiverLights';
import './LessonLights.css';
import './FirstLesson.css';

const guides=[...basics,...reliability];

function LessonLights({levels,id}){
 return <ol className="lesson-lights" aria-label="六关灯火">
   {lessons.map(({id:n,scene})=>{
     const lit=levels[n-1]===2;
     return <li key={n} className={'lesson-lamp'+(lit?' is-lit':'')} aria-current={n===id?'step':undefined}>
       <svg viewBox="-21 -23 42 54" width="36" height="46" aria-hidden="true">
         {n===1&&<LanternArtwork/>}
         {lit?<><circle r="33" fill="url(#lamp-halo)"/><use href="#painted-lamp"/></>:
           <g stroke="currentColor" strokeWidth="1.5" fill="none" opacity=".65">
             <ellipse rx="15" ry="16"/>
             <path d="M0-22v7M-9-15H9M-9 15H9M0 15v12M-6-15q-13 15 0 30M6-15q13 15 0 30"/>
           </g>}
       </svg>
       <span>{scene}</span>
       <span className="sr-only">{['待点亮','已答一题','已点亮'][levels[n-1]]}</span>
     </li>;
   })}
 </ol>;
}

const firstMove={
  1:'选一次航向，翻开三张记录，再换个方向试试。',
  2:'看清出发时的船号，点同一艘船的到岸消息。',
  3:'先不勾选更新，划到对岸。再勾选，划第二趟。',
  4:'从「第一趟 · 到桥」开始，划三桨，再调滑块。',
  5:'把 B 卷设为「超时计零」，再重判原卷。看看 A 比平均分高多少。',
  6:'先补回 5 条失败记录，再把其余记录找齐。看看成功率怎么变。',
};

function LabQuizLink({id}){
 const {levels}=useProgress();
 const score=levels[id-1];
 const {labs}=useLearning();
 // Use the same receipt as LabMark. The two comparison runs can be done
 // in either order and optional follow-ups never block the formal quiz.
 if(!labs['j'+id])return null;
 return <div className="first-quiz-step">
   <a className={(score===2?'arl-link':'arl-btn')+' first-quiz-link'} href="#quiz">
     {['去答题 · 答对两题点灯','继续答题 · 还差一题','回看闯关题'][score]}<Icon name="arrow" size={18}/>
   </a>
   <small>师父复盘可选，点灯只看两道闯关题。</small>
 </div>;
}

function Quiz({lesson:l}){
 const {levels,earn,count,volatile}=useProgress();
 const saved=levels[l.id-1];
 const [step,setStep]=useState(null);
 const [selected,select]=useState(null);
 const [review,setReview]=useState(false);
 const title=useRef();
 const {search}=useLocation();
 const requested=new URLSearchParams(useIsBrowser()?search:'').get('question');
 // Direct review links can never jump over an unsolved question.
 const first=requested==='1'?0:requested==='2'&&saved>0?1:saved===1?1:0;
 const i=step??first;
 const key='j'+l.id+'.'+i;
 const record=useLearning().quizzes[key];
 const q=l.questions[i];
 const picked=selected!==null;
 const passed=picked&&q.correct===selected;
 const finish=passed&&i===1;
 const oneLeft=passed&&i===0&&saved===1;
 const outcome=review?'review':count===6?'complete':'lit';
 const message=review?l.scene+'复习完成':count===6?'六关已通，六灯齐明！':l.scene+'亮灯了！';
 useEffect(()=>{
   if(saved===0){setStep(null);select(null);}
 },[saved]);
 function start(n) {
   select(null);setStep(n);title.current?.focus();
 }
 function answer(n){
   if(passed||n===selected)return;
   recordAttempt('quiz',key,n===q.correct,{choice:n});
   setStep(i);select(n);
   if(i===1&&n===q.correct)setReview(saved===2);
   if(n===q.correct) earn(l.id,i+1);
 }
 return <section className="learn-block quiz-block" id="quiz" tabIndex={-1}>
   <div className="learn-heading"><h2 tabIndex={-1} ref={title}><Icon name="quiz"/>答题闯关</h2><span>第 {i+1} / 2 题</span></div>
   {!finish&&!oneLeft&&(saved===2
     ?<div className="quiz-known"><Icon name="check" size={17}/>这关的灯已点亮。重新练习会保留朱印。</div>
     :<p className="quiz-light-tip">{saved===1&&i===1?'再答对一题，':'答对两题，'}点亮{l.scene}的灯，收下一枚朱印。</p>)}
   <h3>{q.prompt}</h3>
   {!passed&&<details className="lesson-hint" key={key}>
     <summary>没想好？看一条提示</summary>
     <p>{q.hint}</p>
   </details>}
   <div className="quiz-answers">{q.choices.map((o,n)=>
     <button key={n} type="button" disabled={passed||n===selected} aria-pressed={n===selected} onClick={()=>answer(n)} className={n===selected?(passed?'right':'wrong'):''}>
       <b>{'ABC'[n]}</b><span>{o.text}</span>{n===selected&&<Icon name={passed?'check':'close'}/>}
     </button>)}</div>
   <div role="status" aria-live="polite">{picked&&<div className={'quiz-result '+(passed?'right':'wrong')}>
     <strong>{passed?'答对了！':'再想一想。'}</strong>{q.choices[selected].reason}{!passed&&' 换个选项试试。'}
     {oneLeft&&<b className="first-one-left">还差一题，就能点亮{l.scene}。</b>}
     {finish&&<span className="sr-only">{message} 已点亮 {count} 盏灯。</span>}</div>}</div>
   {picked&&!passed&&<details className="lesson-hint" key={'help'+key}>
     <summary>回看这一关的要点</summary>
     <p>{l.takeaway}</p>
   </details>}
   {passed&&!finish&&<button className="arl-btn" onClick={()=>start(1)}>下一题<Icon name="arrow"/></button>}
   {finish&&<section className="quiz-earned" data-outcome={outcome} aria-labelledby="light-heading">
     <span className="arl-stamp earned">{l.scene}印</span>
     <div className="light-copy">
       <h3 id="light-heading">{message}</h3>
       <small>第{numerals[l.id]}关{review?' · 已有朱印':'通过'}　已点亮 {count} / 6 盏灯</small>
     </div>
     <LessonLights levels={levels} id={l.id}/>
     <p className="light-recap">{l.takeaway}</p>
     <div className="quiz-links"><button type="button" className="arl-link" onClick={()=>start(0)}>再练一次</button></div>
   </section>}
   {!picked&&i===1&&<button className="arl-link" onClick={()=>start(0)}>回看第一题</button>}
   <div className="quiz-track">
     <span>{!record?'本题待测':record.last?(record.correct===record.attempts?'本题已答对':'本题已订正'):'本题待复练'}
       {record&&' · '+record.attempts+' 次作答，答对 '+record.correct+' 次'}</span>
     {picked&&<StudyResult item={'quizzes.'+key}/>}
   </div>
   {volatile&&<p className="arl-note">浏览器无法写入本地存储。仍可继续闯关，刷新后进度可能丢失。</p>}
 </section>;
}


// Put familiar words first in the drawer. Search still covers every term.
const vocabulary=[
  ['observation','action','reward','agent','env','policy','rl'],
  ['trajectory','rollout','batch'], ['action','reward','policy','training'],
  ['reward','return','discount'], ['token','mean','advantage','grpo','verifier'],
  ['policy','rollout','verifier'],
];

function FocusTop({id}){
 const {levels,visit}=useProgress();
 const [open,show]=useState(false);
 useEffect(()=>{visit(id);},[id,visit]);
 return <header className="focus-top">
   <nav className="arl-wrap" aria-label="本课工具">
     <Link className="arl-link" to="/"><Icon name="back" size={17}/>返回 3D 总图</Link>
     <div className="focus-progress">
       <span>入门六关</span> {id} / 6
       <ol aria-hidden="true">{levels.map((score,i)=>
         <li key={i} data-score={score} aria-current={i+1===id?'step':undefined}/>)}</ol>
     </div>
     <button type="button" className="arl-link" aria-haspopup="dialog" onClick={()=>show(true)}>
       <Icon name="book" size={17}/>术语词典
     </button>
   </nav>
   {open&&<GlossaryDrawer ids={vocabulary[id-1]} onClose={()=>show(false)}/>}
 </header>;
}

function FurtherReading({lesson:l,guide:g}){
 const {id}=l,sys=lessonToSystem[id-1];
 const {quizzes}=useLearning();
 const wrong=[0,1].find(i=>quizzes['j'+id+'.'+i]?.last===false);
 const extra=useRef(null);
 const {hash}=useLocation();
 useEffect(()=>{
   if(hash==='#further'&&extra.current)extra.current.open=true;
 },[hash]);
 return <details id="further" ref={extra} className="focus-extra">
   <summary>学有余力 · 延伸资料</summary>
   <Pause kind="换题复习" item={g.transfer}/>
   {wrong!==undefined&&<Link className="arl-link" to={'/tutor/?focus=quizzes.j'+id+'.'+wrong}>请师父讲解错题 <Icon name="arrow" size={16}/></Link>}
   <section className="bridge-note"><h3>换成编程智能体呢？</h3><p>{g.bridge}</p>
     <Link className="arl-link" to={systemPath(sys)}>对应实战 · {stages[sys-1][0]} <Icon name="arrow" size={16}/></Link>
   </section>
   {id===4&&<div className="field-note"><strong>试试两条路线</strong>小船被安排走过远路，与它自己愿意走远路，有什么区别？<Link to="/crossing/">让它练六趟，再关掉探索 →</Link></div>}
   {id===5&&<div className="field-note"><strong>进阶选做</strong><Link to="/missions/grpo/">给四份答案打完分，下一次答对的概率会变多少？ →</Link></div>}
   <Further refs={g.refs}/>
   <div className="focus-tools">
     <Link to="/journey/">六课目录</Link>
     <Link className="focus-journal" to="/progress/">修炼手记</Link>
     <Link to="/coach/">师父带练</Link>
   </div>
 </details>;
}

function NextLesson({id}){
 const {levels}=useProgress();
 const next=lessons[id];
 return <footer className="focus-next">
   <Link className="arl-btn" to={next?resumeCourse(next.id,levels):roomPath('ferry','lab')}>
     {next?'下一课 · '+next.title:'回问津渡 · 动手做本境实验'} <Icon name="arrow" size={18}/>
   </Link>
 </footer>;
}

export default function Lesson({id}){
 const anchors=useBrokenLinks();
 for(const part of ['story','lab','worked','quiz','further'])anchors.collectAnchor(part);
 const l=lessons[id-1],g=guides[id-1];
 // Classic Layout always mounts the site navbar. A lesson keeps the theme,
 // metadata and skip link, but uses its own compact reading tools.
 return <LayoutProvider>
   <PageMetadata title={'第'+numerals[id]+'关 · '+l.title} description={l.intro+' '+l.takeaway}/>
   <SkipToContent/>
   <FocusTop id={id}/>
   <main className={'arl-wrap focus-course study-page'+(id===1?' first-lesson':'')} key={id} id={SkipToContentFallbackId}>
     <header className="lesson-head">
       <div><div className="arl-kicker">第{numerals[id]}课 · {l.scene}</div><h1>{l.title}</h1><p>{l.concept}</p></div>
       <Scene id={id}/>
     </header>
     <section className="study-copy" id="story">
       <div className="field-note"><strong>本课目标</strong>{g.goal}</div>
       <p className="story-intro">{l.intro}</p>
       <p>{g.lead}</p>
       {explainSections(g.sections,vocabulary[id-1]).map(section=><React.Fragment key={section.title}>
         <h2>{section.title}</h2><p>{section.body}</p>
       </React.Fragment>)}
     </section>
     <section id="worked">
       <h2><Icon name="book"/>拆一个例子</h2>
       <Worked example={g.example}/>
       <Pause item={g.pitfall}/>
     </section>
     <section className="learn-block lab-block" id="lab" tabIndex={-1}>
       <div className="learn-heading"><h2><Icon name="experiment"/>互动实验</h2></div>
       <p className="focus-move">{firstMove[id]}</p>
       {id!==2&&<details className="lesson-hint"><summary>先猜一猜，再看操作步骤</summary>
         <p>{g.predict}</p>
         <ol className="lab-instructions">{g.steps.map(s=><li key={s}>{s}</li>)}</ol>
       </details>}
       <Experiment id={id}/>
       <Pause kind="做完再看" item={{question:'怎么解释实验结果？',answer:g.reveal}}/>
       <LabQuizLink id={id}/>
     </section>
     <Quiz lesson={l}/>
     {l.transition&&<section className="bridge-note lesson-transition" aria-labelledby="transition-heading">
       <h3 id="transition-heading">{l.transition.title}</h3>
       <p>{l.transition.recap}</p>
       <p>{l.transition.setup}</p>
       <Pause kind="先算一算" item={l.transition}/>
     </section>}
     <FurtherReading lesson={l} guide={g}/>
     <NextLesson id={id}/>
   </main>
 </LayoutProvider>;
}
