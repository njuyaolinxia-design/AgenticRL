import React, {useRef} from 'react';
import Link from '@docusaurus/Link';
import painting from '../../../static/img/eight-realms.webp';
import guardians from '../../../static/img/eight-guardians.webp';
import {Icon, numerals, course} from '../common';
import {domains} from '../domains';
import {lessons} from '../lessons';
import {stages, systemPath} from '../path';
import {advanced, advancedPath} from '../tracks';
import {regions, byId, route} from './regions.js';

const paths = [
  'M190 840 Q275 940 365 890T500 880',
  'M500 880 C635 935 733 766 830 820',
  'M830 820 Q941 700 863 585T840 450',
  'M840 450 C714 511 735 361 604 483 Q554 546 495 530',
  'M495 530 Q407 434 303 508T185 550',
  'M185 550 C41 416 76 280 210 240',
  'M210 240 C347 168 385 350 540 254 Q592 233 630 205',
];

export function Guardian({region}) {
  const i = regions.indexOf(region);
  return <div className="wd-spirit" aria-hidden="true">
    <span style={{backgroundImage:'url('+guardians+')', backgroundPosition:(i%4)*100/3+'% '+(i<4?0:100)+'%'}}/>
  </div>;
}

export function Seal({region}) {
  return <span className="wd-seal" aria-hidden="true">{region.reward.slice(0,2)}</span>;
}

export function Atlas({region, progress, select, start, sail}) {
  const {scores, relics, next} = progress;
  const done = relics.includes(region.id);
  const count = scores[region.id];
  const index = regions.indexOf(region);
  const stage = useRef();
  function tilt(e) {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = stage.current.getBoundingClientRect();
    stage.current.style.setProperty('--turn', 3 * ((e.clientX-box.left)/box.width-.5)+'deg');
    stage.current.style.setProperty('--lean', -3 * ((e.clientY-box.top)/box.height-.5)+'deg');
  }
  return <>
    <div className="wd-atlas">
      <div className="wd-stage" ref={stage} onPointerMove={tilt} onPointerLeave={()=>{
        stage.current.style.removeProperty('--turn');
        stage.current.style.removeProperty('--lean');
      }} role="group" aria-label="八境地图，点选任意地标查看挑战">
        <div className="wd-layer">
          <img src={painting} fetchPriority="high" width="1536" height="1024" alt="江南渡口沿水车、赤炉、云关、镜湖、竹林、雷塔通往雪峰"/>
          <div className="wd-weather" style={{opacity:relics.length/8}}/>
          <div className="wd-mist"/>
          <svg className="wd-road" aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none">
            {paths.map((d,i)=><path key={d} d={d} className={relics.includes(regions[i].id)?'lit':''}/>)}
          </svg>
          {regions.map((r,i)=><button key={r.id} type="button" className="wd-pin" data-realm={r.id}
            style={{left:r.pos[0]+'%', top:r.pos[1]+'%'}} onClick={()=>select(r.id)} aria-pressed={r===region}
            aria-label={r.place+'，'+r.skill+'，已破 '+scores[r.id]+' / '+r.moves.length+' 招'}>
            <i>{relics.includes(r.id)?<Icon name="check" size={15}/>:numerals[i+1]}</i>
            <strong>{r.place}</strong><small>{r.skill}</small>
          </button>)}
        </div>
      </div>
      <article key={region.id} className="wd-poster" aria-live="polite">
        <div className="wd-intro">
          <Guardian region={region}/>
          <div><small>第{numerals[index+1]}境 · {region.skill}</small>
            <h2>{region.place}</h2>
            <b>{region.spirit} · {region.title}</b></div>
        </div>
        <p>{region.story}</p>
        <div className="wd-treasure"><Icon name="seal" size={17}/>
          {done?'已获':'首胜得'} {region.reward}<span>{done?'已通关':count+' / '+region.moves.length+' 招'}</span>
        </div>
        <button type="button" className="wd-btn wd-primary wd-start" onClick={()=>start(region.id)}>
          {done?'再战':count?'继续第'+numerals[count+1]+'招':'挑战'+region.spirit}<Icon name="arrow"/>
        </button>
      </article>
    </div>
    <div className="wd-shortcut">
      <div><b>新手主线</b>
        {route.slice(0,3).map((id,i)=><React.Fragment key={id}>
          {i>0&&<Icon name="arrow" size={16}/>}
          <button type="button" onClick={()=>select(id)} aria-pressed={region.id===id}>
            {relics.includes(id)&&<Icon name="check" size={15}/>}{byId(id).place}
          </button></React.Fragment>)}
      </div>
      <button type="button" className="wd-sail" onClick={sail} aria-haspopup="dialog"><Icon name="cube" size={17}/>书院 3D 行舟</button>
    </div>
    <p className="wd-guide">{next?'任意选境，答对一招破一层护盾。每境首胜收一枚法印，答错可原地再试。':'八境圆满。带着八枚法印登问道峰，去做一次可复验的训练实验。'}</p>
  </>;
}

const modules=domains.flatMap(d=>d.modules);
const frameworkNames={'agent-lightning':'Agent Lightning','uni-agent':'Uni-Agent',areal:'AReaL',
  transferqueue:'TransferQueue',openrlhf:'OpenRLHF',rllm:'rLLM',roll:'ROLL',belayer:'Belayer',laminar:'Laminar'};

export function Study({region}) {
  const {journey, systems, chapters, frameworks, link} = region;
  return <section className="wd-study" key={region.id}>
    <div><Icon name="book"/><b>{region.place} · 随行课</b>
      <Link to={link[1]}>{link[0]} <Icon name="arrow" size={15}/></Link>
    </div>
    <details><summary>展开相关课程与源码</summary>
      <div className="wd-links">
        {journey.map(id=><Link to={course(id)} key={'j'+id}>入门 {id} · {lessons[id-1].concept}</Link>)}
        {systems.map(id=><Link to={systemPath(id)} key={'s'+id}>系统 {id} · {stages[id-1][0]}</Link>)}
        {chapters.map(id=><Link to={advancedPath(id)} key={id}>{advanced.find(c=>c[0]===id)[1]}</Link>)}
        {frameworks.map(id=><Link to={'/docs/frameworks/'+id+'/intro/'} key={id}>{frameworkNames[id]||id} · 源码</Link>)}
        {region.modules.map(id=><Link to={'/map/#m'+id} key={id}>知识 {id} · {modules.find(m=>m.id===id).title}</Link>)}
      </div>
    </details>
  </section>;
}
