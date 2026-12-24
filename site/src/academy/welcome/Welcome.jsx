import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import {useHistory,useLocation} from '@docusaurus/router';
import {Icon,numerals,resumeCourse} from '../common';
import {learningKey} from '../learning';
import {storageKey as worldKey} from '../world/progress';
import './Welcome.css';

// The rehearsal never touches course marks, world scores or daily tasks.
const key='arl.welcome.v1';
let session='';
function firstVisit(){
  try{
    const store=window.localStorage;
    return !session&&!store.getItem(key)&&!store.getItem(learningKey)&&!store.getItem(worldKey)
      &&!store.getItem('arl.academy.v1');
  }catch{return !session;}
}
function remember(status){
  if(session==='done')return;
  session=status;
  try{if(window.localStorage.getItem(key)!=='done')window.localStorage.setItem(key,status);}
  catch{/* Dismissal still works within this tab. */}
}

const steps=['选起点','试一桨','找错题'];
const paths=[
  ['book','刚接触强化学习','入门六关','点首页地名牌，预览后点「进入本关」。从问津渡学起，答对两题就能点灯。','/journey/1/','从问津渡开始'],
  ['compass','想边玩边测','八境历练','在八境地图选一处地点，靠近灵兽或点挑战，用答题破招。完成本境招式后，再参加突破考核。','/world/','进入八境历练'],
  ['cube','想动手搭系统','verl 综合实战','跟着一道加法题读源码、排故障、跑训练。做完后沿工程师路线学调优，再试独立挑战。','/projects/verl/','训练加法助手'],
  ['search','已经会读日志','独立挑战','先找证据，再做对照实验，最后交修复方案。需要示范时，回工程师路线练一遍。','/challenge/','进入独立挑战'],
];

function River({move}){
  return <svg className="wg-river" viewBox="0 0 404 116" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="404" height="116" fill="#e8ead6"/>
    <circle cx="315" cy="23" r="14" fill="#cf6747" opacity=".87"/>
    <path fill="#abc3b8" d="M0 7 20 23 36 15 44 24 77 4 94 10 137 41 165 18 184 30 201 23 227 34 254 16 262 14 301 36 320 26 333 32 374 3 396 26 404 13V64H0Z"/>
    <path fill="#628a7e" opacity=".72" d="M0 38 25 25 43 44 66 24 89 30 130 49 152 35 180 40 198 29 225 42 260 47 298 34 319 43 360 31 404 4V70H0Z"/>
    <path fill="#c0d9ca" d="M0 49Q144 45 404 49V116H0Z"/>
    <path fill="none" stroke="#fff9e4" strokeWidth="2" opacity=".8" d="M3 54h147m5-1h68m16 0h154M71 75h50m118 13h24M60 102h77m187-14h63M230 61h57m-92 44h88"/>
    <path fill="#396154" d="M0 20 9 35 24 38 35 59 11 82 0 80M404 26l-20 19-12 25 13 17 19 2M0 112l12-13 20 9 22 8H0M399 100l-36 16h41v-16"/>
    <path fill="none" stroke="#396154" strokeWidth="1.8" d="M111 16q6-1 8 4 3-6 12-6m-35 9q5 0 7 4 2-5 9-6"/>
    <path fill="#35584d" d="M167 73l11-18 6 1 13-21 12 5 16 34Z"/>
    <path fill="#739384" d="M167 73l11-18 6 1 13-21-5 19-15 18m26-12 6-20 16 34Z"/>
    <path fill="none" stroke="#fffae4" strokeWidth="2.4" d="M160 74q30 3 71 1m-57 5h26"/>
    <path fill="none" stroke={move==='straight'?'#9d311d':'#275940'} strokeWidth="2.6" strokeDasharray="4 5"
      d={move==='straight'?'M62 66H157':move?'M62 66C128 66 112 95 203 95S290 66 345 66':'M62 66H113'}/>
    <g className="wg-boat" data-move={move}>
      <path d="m-24 -6 10 10H8L24-7Q4 1-24-6Z" fill="#663b24"/>
      <path d="M-14-5v-5q0-13 11-13H0q10 0 11 12v6Z" fill="#b13e27"/>
      <path fill="#512e20" d="M-8-5v-6q0-8 6-8 6 0 6 9v5Z"/>
      <path stroke="#fff4d0" strokeWidth="1.5" d="M-13 7H4m4 0h6"/>
    </g>
  </svg>;
}

function Rehearsal({passed,mark}){
  const [move,steer]=useState('');
  const [answer,answerWith]=useState('');
  const right=move==='right';
  const choices=[
    ['observation','前方有礁石','这是小船看见的情况，叫观察。奖励是行动后得到的分数。'],
    ['reward',right?'得 0 分':'得 −1 分','答对了。0 分也算奖励。'],
    ['action',right?'向右绕行':'直行','这是小船选择的动作。再找找行动后得到的分数。'],
  ];
  function choose(value){
    steer(value);
    answerWith('');
    mark(false);
  }
  return <>
    <p>第一关先听讲解，再点「做实验」。选好航向，翻完三张卡，点「去答题」。这里先试划一桨。</p>
    <River move={move}/>
    <div className="wg-pick" role="group" aria-label="选择航向">
      {[['straight','直行'],['right','向右绕行']].map(([id,label])=>
        <button type="button" key={id} data-guide={id} aria-pressed={id===move} onClick={()=>choose(id)}>{label}</button>)}
    </div>
    <div role="status">{move&&<p>{right?'绕开礁石，得 0 分。':'撞到礁石，得 −1 分。'}来试答一题。</p>}</div>
    {move&&<fieldset className="wg-pick">
      <legend>哪一条记录是刚才这一桨的奖励？</legend>
      {choices.map(([id,label])=><button type="button" key={id} data-guide={id} aria-pressed={answer===id}
        onClick={()=>{answerWith(id);mark(id==='reward');}}>{label}</button>)}
    </fieldset>}
    <div role="status">{answer&&<p className="wg-tip" data-error={!passed}>{choices.find(c=>c[0]===answer)[2]}</p>}</div>
  </>;
}

const destinations=[
  ['map','知识地图','这里有学习顺序和各境清单。要集中订正错题，再找找记录学习情况的入口。'],
  ['journal','修炼手记','打开「修炼手记」的「待复练」，点一条记录就能回原题。订正后，可在「间隔复习」查看下次练习时间。'],
  ['world','八境历练','这里能挑战灵兽，练习刚学过的知识。要找自己的错题，再试试另一个入口。'],
];
function Guide({close,next,levels,launch}){
  const [step,go]=useState(0);
  const [choice,pick]=useState(-1);
  const [passed,mark]=useState(false);
  const [destination,find]=useState('');
  const title=useRef(null);
  const panel=useRef(null);
  const route=paths[choice];
  const complete=step===2&&destination==='journal';
  const resume=choice===0&&next&&(next>1||levels[0]===1);
  useEffect(()=>{
    title.current.focus({preventScroll:true});
    panel.current.scrollIntoView({block:'start'});
  },[step]);
  function change(n){
    mark(false);
    find('');
    go(n);
  }
  return <section className="wg-guide" aria-label="新手指南" ref={panel} data-step={step+1}
    onKeyDown={e=>{if(e.key==='Escape')close();}}>
    <div className="wg-card">
      <header><strong>新手指南</strong><span>演练不计入成绩</span>
        <button type="button" data-guide="close" onClick={close}><Icon name="close" size={17}/>{complete?'关闭':'跳过'}</button>
      </header>
      <ol>{steps.map((label,i)=><li key={label} aria-current={i===step?'step':undefined} data-complete={i<step||complete}>
        <span>{i<step||complete?<Icon name="check" size={17}/>:i+1}</span>{label}
      </li>)}</ol>
      <div className="wg-content">
        <h2 ref={title} tabIndex={-1}>{['你想从哪里出发？','试着划一桨，再答一道题','正式闯关答错了，去哪儿找原题？'][step]}</h2>
        {step===0&&<>
          <p>先选一个目标。三步练完，再带你去对应的起点。</p>
          <div className="wg-routes" role="group" aria-label="选择学习目标">
            {paths.map(([icon,goal,name],i)=><button type="button" key={name} data-route={i}
              aria-pressed={choice===i} onClick={()=>pick(i)}>
              <Icon name={icon} size={20}/><span>{goal}<b>{name}</b></span>
            </button>)}
          </div>
          <div role="status">{route&&<p className="wg-tip">{route[3]}</p>}</div>
        </>}
        {step===1&&<Rehearsal passed={passed} mark={mark}/>}
        {step===2&&<>
          <p>首页有这三个入口。试着找出能看到自己错题的那个。</p>
          <div className="wg-pick" role="group" aria-label="找到错题入口">
            {destinations.map(([id,label])=><button type="button" key={id} data-guide={id} aria-pressed={destination===id}
              onClick={()=>{find(id);if(id==='journal')remember('done');}}>{label}</button>)}
          </div>
          <div role="status">{destination&&<p className="wg-tip" data-error={!complete}>{destinations.find(d=>d[0]===destination)[2]}</p>}</div>
          {complete&&<section className="wg-finish">
            <h3><Icon name="seal" size={20}/>三步完成 · {route[2]}</h3>
            <p>{route[3]}</p>
            <Link className="arl-btn" data-guide="launch" onClick={launch} to={resume?resumeCourse(next,levels):route[4]}>
              {resume?'继续第'+numerals[next]+'关':route[5]}<Icon name="arrow" size={17}/>
            </Link>
          </section>}
        </>}
        <footer>
          {step>0&&<button type="button" data-guide="back" onClick={()=>change(step-1)}><Icon name="back" size={17}/>上一步</button>}
          {step<2&&<button type="button" className="arl-btn" data-guide="next" disabled={step===0?!route:!passed}
            onClick={()=>change(step+1)}>{step===0?'试一桨':'学会找错题'}<Icon name="arrow" size={17}/></button>}
          {complete&&<button type="button" data-guide="restart" onClick={()=>change(0)}>换个起点</button>}
        </footer>
        {complete&&<div className="wg-muted">
          <p>查学习顺序看<Link to="/map/">知识地图</Link>，挑战灵兽去<Link to="/world/">八境历练</Link>，想练排障走<Link to="/engineer/">工程师路线</Link>。错题和复习安排都在<Link to="/progress/">修炼手记</Link>。拿到法宝后，去<Link to="/growth/">修炼者成长</Link>佩戴它、接委托。</p>
          <p>请用同一浏览器继续学习。菜单里可以重开「新手指南」。</p>
        </div>}
      </div>
    </div>
  </section>;
}

export default function Welcome({next,levels}){
  const {pathname,search,hash}=useLocation();
  const history=useHistory();
  const [mode,setMode]=useState('hidden');
  useEffect(()=>{
    if(!search&&!hash&&firstVisit())setMode('invite');
  },[]);
  useEffect(()=>{
    const params=new URLSearchParams(search);
    if(params.get('guide')!=='1')return;
    setMode('guide');
    // Consume the request so the menu can reopen the guide on the same page.
    params.delete('guide');
    history.replace({pathname,search:params.toString(),hash});
  },[search,pathname,history,hash]);
  function close(){
    remember('skip');
    setMode('hidden');
    requestAnimationFrame(()=>document.querySelector('.scroll-heading .arl-btn')?.focus({preventScroll:true}));
  }
  if(mode==='guide')return <Guide {...{close,next,levels}} launch={()=>setMode('hidden')}/>;
  if(mode!=='invite')return null;
  return <aside className="wg-invite" aria-label="第一次来">
    <Icon name="compass" size={19}/>
    <span>第一次来？<b>三步学会选关、做实验、找错题。</b></span>
    <button type="button" data-guide="open" onClick={()=>setMode('guide')}>新手指南<Icon name="arrow" size={16}/></button>
    <Link to="/story/" data-guide="mentor" onClick={()=>remember('skip')}>跟师父学</Link>
    <button type="button" data-guide="skip" onClick={close}>跳过</button>
  </aside>;
}
