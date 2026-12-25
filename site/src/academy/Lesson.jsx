import StudyResult from './StudyResult';
import {useCurriculum} from './useCurriculum';
import {mainQuest,lessonTarget} from './mainQuest';
import React,{useEffect,useState,useRef} from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import explainSections from '../components/explainSections';
import {useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {recordAttempt} from './learning';
import {useLearning} from './useLearning';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Scene,Progress,Icon,useProgress,numerals,course,Stamps,pad} from './common';
import {lessons} from './lessons';
import {domains} from './domains';
import {basics} from './basics';
import {reliability} from './reliability';
import {Worked,Pause,Further} from './StudyTools';
import {lessonToSystem,stages,systemPath} from './path';
import Experiment from './Experiments';
import {LanternArtwork} from './RiverLights';
import './LessonLights.css';
import './FirstLesson.css';

const guides=[...basics,...reliability];
const modules=domains.flatMap(d=>d.modules);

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
  2:'看清出发时的船号，点同一艘船的到岸消息。',
  3:'先不勾选更新，划到对岸。再勾选，划第二趟。',
  4:'从「第一趟 · 到桥」开始，划三桨，再调滑块。',
  5:'把 B 卷设为「超时计零」，再重判原卷。看看 A 比平均分高多少。',
  6:'先补回 5 条失败记录，再把其余记录找齐。看看成功率怎么变。',
};

function ChapterNav({id}){
 const {levels}=useProgress();
 const score=levels[id-1];
 const quiz=<a href="#quiz">{['去答题','继续答题','回看闯关题'][score]}</a>;
 return <nav className={'chapter-nav'+(id===1?'':' lesson-entry')} aria-label="本课导航">
   {id===1?<><a href="#lab">做实验</a>{quiz}<a href="#story">听讲解</a><a href="#worked">拆例子</a></>:
     <><a className="lesson-lab-link" href="#lab">
       <span>{firstMove[id]}</span><strong>做实验<Icon name="arrow" size={17}/></strong>
     </a>
     <a href="#story">听讲解</a><a href="#worked">拆例子</a>{quiz}</>}
   <a href="#further">选读</a>
 </nav>;
}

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
   {id!==1&&score!==2&&<a className="lesson-example-link" href="#worked">先看例子</a>}
   <small>师父复盘可选，点灯只看两道闯关题。</small>
 </div>;
}

function AfterLesson({showAlbum,restart}){
 const {course,saved,world}=useCurriculum();
 const task=mainQuest({course,saved,world});
 const {next}=course;
 const note=task.kind==='battle'?'来跟'+task.region.spirit+'过招。'+task.hint+'。':
   task.kind==='trial'&&task.id==='ferry'?'已经学过估值和折扣，试着用它们解三道题。':
   task.kind==='lesson'?task.title:task.label+' · '+task.title;
 return <>
   <p className="light-next">{note}</p>
   <div className="quiz-links">
     <Link className="arl-btn" to={task.path}>{task.action}<Icon name="arrow"/></Link>
     {!!next&&task.kind!=='lesson'&&<Link className="arl-link" to={lessonTarget(next,course,saved).path}>先学第{numerals[next]}关</Link>}
     <Link className="arl-link" to="/">回首页看灯</Link>
     <button className="arl-link" onClick={showAlbum}>我的印谱</button>
     <button className="arl-link" onClick={restart}>再练一次</button>
   </div>
 </>;
}

function Quiz({lesson:l}){
 const {levels,earn,count,volatile}=useProgress();
 const saved=levels[l.id-1];
 const [step,setStep]=useState(null);
 const [selected,select]=useState(null);
 const [album,showAlbum]=useState(false);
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
   {picked&&!passed&&<Link className="arl-link" to={'/tutor/?focus=quizzes.'+key}>请师父拆解这道题 <Icon name="arrow" size={16}/></Link>}
   {passed&&!finish&&<button className="arl-btn" onClick={()=>start(1)}>下一题<Icon name="arrow"/></button>}
   {finish&&<section className="quiz-earned" data-outcome={outcome} aria-labelledby="light-heading">
     <span className="arl-stamp earned">{l.scene}印</span>
     <div className="light-copy">
       <h3 id="light-heading">{message}</h3>
       <small>第{numerals[l.id]}关{review?' · 已有朱印':'通过'}　已点亮 {count} / 6 盏灯</small>
     </div>
     <LessonLights levels={levels} id={l.id}/>
     <p className="light-recap">{l.takeaway}</p>
     <AfterLesson showAlbum={()=>showAlbum(true)} restart={()=>start(0)}/>
   </section>}
   {!picked&&i===1&&<button className="arl-link" onClick={()=>start(0)}>回看第一题</button>}
   <div className="quiz-track">
     <span>{!record?'本题待测':record.last?(record.correct===record.attempts?'本题已答对':'本题已订正'):'本题待复练'}
       {record&&' · '+record.attempts+' 次作答，答对 '+record.correct+' 次'}</span>
     {picked&&<StudyResult item={'quizzes.'+key}/>}
     <Link to="/progress/">修炼手记 <Icon name="arrow" size={16}/></Link>
   </div>
   {volatile&&<p className="arl-note">浏览器无法写入本地存储。仍可继续闯关，刷新后进度可能丢失。</p>}
   {album&&<Stamps onClose={()=>showAlbum(false)}/>}
 </section>;
}

function StudyNav({id}){
 const {levels,count,visit}=useProgress();
 useEffect(()=>{visit(id);},[id,visit]);
 return <aside className="study-nav" aria-label="六关进度">
   <Link to="/journey/" className="arl-link"><Icon name="back" size={17}/>入门六关</Link>
   <Progress count={count}/>
   <ol>{lessons.map(l=><li key={l.id}>
     <Link to={course(l.id)} aria-current={l.id===id?'page':undefined}><span>{levels[l.id-1]===2?<Icon name="check" size={16}/>:numerals[l.id]}</span>{l.scene}</Link>
   </li>)}</ol>
   <Link to="/map/" className="arl-link"><Icon name="map" size={16}/>知识地图</Link>
   <Link to="/glossary/" className="arl-link desk-ref"><Icon name="search" size={16}/>术语词典</Link>
   <Link to="/library/" className="arl-link desk-ref"><Icon name="book" size={16}/>视频与教材</Link>
 </aside>;
}
const vocabulary=[
  ['agent','env','observation','action','reward'], ['trajectory','rollout'], ['action'],
  ['reward','return','discount'], ['token','mean'], ['policy'],
];
export default function Lesson({id}){
 const anchors=useBrokenLinks();
 for (const part of ['story','lab','worked','quiz','further']) anchors.collectAnchor(part);
 const l=lessons[id-1], g=guides[id-1], sys=lessonToSystem[id-1];
 const first=id===1;
 const navigation=<ChapterNav id={id}/>;
 const story=<section className="study-copy" id="story">
   {first&&<h2>选读 · {l.concept}</h2>}
   <div className="field-note"><strong>学完这关</strong>{g.goal}</div>
   <p className="story-intro">{l.intro}</p>
   <p>{g.lead}</p>
   {explainSections(g.sections,vocabulary[id-1]).map(section=><React.Fragment key={section.title}><h2>{section.title}</h2><p>{section.body}</p></React.Fragment>)}
 </section>;
 const instructions=id!==2&&<>
   <p className="lab-predict"><strong>先猜一猜</strong>{g.predict}</p>
   <details className="lesson-hint"><summary>查看操作步骤</summary>
     <ol className="lab-instructions">{g.steps.map(s=><li key={s}>{s}</li>)}</ol>
   </details>
 </>;
 const reveal=<Pause kind="做完再看" item={{question:'怎么解释实验结果？',answer:g.reveal}}/>;
 return <Layout title={'第'+numerals[id]+'关 · '+l.title} description={l.intro+' '+l.takeaway}>
   <main className={'study-shell arl-wrap'+(first?' first-lesson':'')}>
     <StudyNav id={id}/>
     <div className="study-page" key={id}>
       <header className="lesson-head">
         <div><div className="arl-kicker">第{numerals[id]}关 · {l.scene}</div><h1>{l.title}</h1><p>{first?'选航向，翻三张卡，答对两题点灯。':l.concept}</p></div>
         {!first&&<Scene id={id}/>}
       </header>
       {!first&&<>{navigation}{story}</>}
       <section className="learn-block lab-block" id="lab" tabIndex={-1}>
         <div className="learn-heading"><h2><Icon name="experiment"/>互动实验</h2></div>
         {!first&&instructions}
         <Experiment id={id}><LabQuizLink id={id}/></Experiment>
         {!first&&reveal}
       </section>
       {first&&<><Quiz lesson={l}/>{navigation}{story}</>}
       <section id="worked">
         {first&&<>
           <h2>选读 · 把两条路线放在一起看</h2>
           {instructions}
           {reveal}
         </>}
         <Worked example={g.example}/>
         <Pause item={g.pitfall}/>
         {id===4&&<div className="field-note"><strong>试试两条路线</strong>小船被安排走过远路，与它自己愿意走远路，有什么区别？<Link to="/crossing/">让它练六趟，再关掉探索 →</Link></div>}
       </section>
       <section className="bridge-note"><h3>换成编程智能体呢？</h3><p>{g.bridge}</p>
         <Link className="arl-link" to={systemPath(sys)}>对应实战 · {stages[sys-1][0]} →</Link>
       </section>
       {!first&&<Quiz lesson={l}/>}
       {l.transition&&<section className="bridge-note lesson-transition" aria-labelledby="transition-heading">
         <h3 id="transition-heading">{l.transition.title}</h3>
         <p>{l.transition.recap}</p>
         <p>{l.transition.setup}</p>
         <Pause kind="先算一算" item={l.transition}/>
         <Link className="arl-link" to={course(id+1)}>下一关 · 到藏卷阁查一查 B 卷的分数 →</Link>
       </section>}
       <section id="further">
         <Pause kind="换题复习" item={g.transfer}/>
         {id===5&&<div className="field-note"><strong>进阶选做</strong><Link to="/missions/grpo/">给四份答案打完分，下一次答对的概率会变多少？ →</Link></div>}
         <Further refs={g.refs}/>
         <Link className="arl-link" to={id===5?'/world/?realm=lake':id===6?'/world/?realm=peak':'/world/?realm=ferry'}>
           <Icon name="map" size={17}/>八境历练 · {id===5?'到明镜湖重评原卷':id===6?'去问道峰核对成功率':'回问津渡挑战引路锦鲤'} →
         </Link>
       </section>
       <div className="lesson-refs"><b>在知识地图中继续读</b><Link to="/map/?realm=ferry#steps">问津渡 · 学习清单</Link>{l.modules.map(n=><Link key={n} to={'/map/#m'+n}>{pad(n)} {modules[n-1].title}</Link>)}</div>
       <div className="lesson-foot">
         <Link to={id===1?'/journey/':course(id-1)}><Icon name="back" size={18}/>{id===1?'课程目录':'上一课'}</Link>
         {id===6&&<Link to="/volume/">把六关串起来 · 训练一艘会选路的小船 <Icon name="arrow" size={16}/></Link>}
         <Link to={id===6?'/systems/':course(id+1)}>{id===6?'进入系统实战':'阅读下一课'}<Icon name="arrow" size={18}/></Link>
       </div>
     </div>
   </main>
 </Layout>;
}
