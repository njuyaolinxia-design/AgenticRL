import React from 'react';
import Link from '@docusaurus/Link';
import MountainStage from './MountainStage';
import {hasStar} from './progress.js';
import guardians from '../../../static/img/eight-guardians.webp';
import {Icon, numerals, course} from '../common';
import {domains} from '../domains';
import {lessons} from '../lessons';
import {stages, systemPath} from '../path';
import {advanced, advancedPath} from '../tracks';
import {regions, byId, route, supports, trialPath} from './regions.js';

export function Star(){
  return <svg className="wd-spark" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
    <path fill="currentColor" d="M12 0C13.9 8.8 15.2 10.1 24 12C15.2 13.9 13.9 15.2 12 24C10.1 15.2 8.8 13.9 0 12C8.8 10.1 10.1 8.8 12 0Z"/>
  </svg>;
}

export function Guardian({region}) {
  const i = regions.indexOf(region);
  return <div className="wd-spirit" aria-hidden="true">
    <span style={{backgroundImage:'url('+guardians+')', backgroundPosition:(i%4)*100/3+'% '+(i<4?0:100)+'%'}}/>
  </div>;
}

export function Seal({region}) {
  return <span className="wd-seal" aria-hidden="true">{region.reward.slice(0,2)}</span>;
}

export function Atlas({region, progress, select, start, sail, clock, setClock, travel}) {
  const {scores, relics, next, inherited, stars} = progress;
  const count = scores[region.id];
  const done = count === region.moves.length;
  const legacy = inherited.includes(region.id);
  const index = regions.indexOf(region);
  const equipped = supports[region.id].filter(id=>relics.includes(id));
  const perfect = region.moves.filter((_,i)=>hasStar(stars[region.id],i)).length;
  return <>
    <div className="wd-atlas">
      <MountainStage {...{region, progress, select, start, clock, setClock, travel}}/>
      <article key={region.id} className="wd-poster" aria-live="polite">
        <div className="wd-intro">
          <Guardian region={region}/>
          <div><small>第{numerals[index+1]}境 · {region.skill}</small>
            <h2>{region.place}</h2>
            <b>{region.spirit} · {region.title}</b></div>
        </div>
        <p>{region.story}</p>
        <div className="wd-treasure"><Icon name="seal" size={17}/>
          {legacy?'旧印保留':done?'已获':'首胜得'} {region.reward}<span>{done?'已通关':count+' / '+region.moves.length+' 招'}</span>
        </div>
        {(equipped.length>0||count>0)&&<div className="wd-lore">
          {equipped.length>0&&<>可用 · {equipped.map(id=>byId(id).reward).join('、')}　</>}
          {count>0&&<span className="wd-star"><Star/> 一击破招 {perfect}/{region.moves.length}</span>}
        </div>}
        {done&&<Link className="wd-btn wd-primary wd-challenge" to={trialPath(region.id)}>
          <Icon name="seal" size={17}/>{progress.passed.includes(region.id)?'已突破 · 再考一次':'挑战突破考核'}<Icon name="arrow" size={17}/>
        </Link>}
        <button type="button" className={'wd-btn wd-start'+(done?'':' wd-primary')} onClick={()=>start(region.id)}>
          {done?'再战':count?'继续第'+numerals[count+1]+'招':'挑战'+region.spirit}<Icon name="arrow"/>
        </button>
        {count>0&&!done&&<button type="button" className="wd-revisit" onClick={()=>start(region.id,true)}>
          从第一招练起 · 保留进度</button>}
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
    <p className="wd-guide">{next?'一次答对得一星，重玩可补星。通关得法宝，解锁本境的三题突破考核。':'已收齐法宝。每境通过一次突破考核，集齐八枚道印可晋升大师。'}</p>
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
