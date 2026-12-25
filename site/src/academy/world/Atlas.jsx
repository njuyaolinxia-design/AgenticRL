import {boatPath,stops} from '../volume/route';
import ChallengeLink from '../challenge/ChallengeLink';
import EngineerLink from '../engineer/EngineerLink';
import ProjectLink from '../verlProject/ProjectLink';
import React, {useRef} from 'react';
import Link from '@docusaurus/Link';
import MountainStage from './MountainStage';
import {hasStar} from './progress.js';
import guardians from '../../../static/img/eight-guardians.webp';
import {Icon, numerals, course} from '../common';
import {concept, routeTo} from '../curriculum.js';
import {lessons} from '../lessons';
import {missions} from '../missions.js';
import {stages, systemPath} from '../path';
import {advanced, advancedPath} from '../tracks';
import {regions, byId, supports, trialPath} from './regions.js';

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

export function Atlas({region, curriculum, select, start, sail, clock, setClock, travel}) {
  const {items, world:progress} = curriculum;
  const item = items.find(r=>r.id===region.id);
  const {scores, relics, next, inherited, stars} = progress;
  const count = scores[region.id];
  const done = count === region.moves.length;
  const legacy = inherited.includes(region.id);
  const index = regions.indexOf(region);
  const equipped = supports[region.id].filter(id=>relics.includes(id));
  const perfect = region.moves.filter((_,i)=>hasStar(stars[region.id],i)).length;
  const poster = useRef(null);
  function chooseStop(event,id) {
    select(id);
    // A tap on the bottom row can leave the selected challenge above a phone's
    // viewport. Keep keyboard focus on the strip and roaming camera untouched.
    if(event.detail && window.innerWidth<=959){
      requestAnimationFrame(()=>poster.current?.scrollIntoView?.({block:'nearest'}));
    }
  }
  return <>
    <div className="wd-atlas">
      <MountainStage {...{region, progress, select, start, clock, setClock, travel}}/>
      <article ref={poster} key={region.id} className="wd-poster" data-cleared={done} aria-live="polite">
        <div className="wd-intro">
          <Guardian region={region}/>
          <div><small>第{numerals[index+1]}境 · {region.skill}</small>
            <h2>{region.place}</h2>
            <b>{region.spirit} · <span>{region.title}</span></b></div>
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
        <Link className="wd-learn" to={routeTo(region.id)}>
          <Icon name="map" size={18}/>本境学习路线
          <small>已完成 {item.done}/{item.total} 步</small><Icon name="arrow" size={16}/>
        </Link>
      </article>
    </div>
    <div className="wd-shortcut">
      <h2>八境直达</h2>
      <button type="button" className="wd-sail" onClick={sail} aria-haspopup="dialog"><Icon name="cube" size={17}/>六关 3D 行舟</button>
    </div>
    <nav className="wd-stops" aria-label="选择修炼地点">
      {items.map(({id,place,label},i)=>{
        const won = scores[id]===byId(id).moves.length;
        return <button key={id} type="button" data-stop={id} onClick={event=>chooseStop(event,id)}
          aria-pressed={region.id===id} aria-current={region.id===id?'location':undefined}
          aria-label={'第'+numerals[i+1]+'境，'+place+'，'+label+(won?'，已通关':'')}>
          <span>{numerals[i+1]}</span>
          <strong>{place}{won&&<Icon name="check" size={16}/>}</strong>
          <small>{label}</small>
        </button>;
      })}
    </nav>
    <p className="wd-guide">{next?'一次答对得一星，重玩可补星。通关得法宝，解锁本境的三题突破考核。':'已收齐法宝。每境通过一次突破考核，集齐八枚道印可晋升大师。'}</p>
    <Study key={region.id} {...{region,item,curriculum,start}}/>
  </>;
}

const frameworkNames={'agent-lightning':'Agent Lightning','uni-agent':'Uni-Agent',areal:'AReaL',
  transferqueue:'TransferQueue',openrlhf:'OpenRLHF',rllm:'rLLM',roll:'ROLL',belayer:'Belayer',laminar:'Laminar'};

function moduleLink(id) {
  return ['/map/#m'+id, '知识 '+id+' · '+concept(id).title];
}

function Study({region,item,curriculum,start}) {
  const {journey, systems, chapters, frameworks, link} = region;
  const {checks,recommended,saved:{evidence}} = curriculum;
  const mission = missions.find(m=>m.id===item.mission);
  const {next} = item;
  const missionNext = mission && mission.path===next?.path;
  let title = next?.title ?? (recommended?'继续学 · '+recommended.place:'查看修炼手记');
  if(missionNext)title = mission.label+' · '+mission.name;
  if(next?.kind==='modules'){
    const number = next.key.slice(1);
    title = next.retry?'重做模块 '+number+' 的自测题':'知识 '+number+' · '+next.title;
  }
  const courses = new Map([
    [boatPath(region.id),'小船实验 · '+stops.find(s=>s.id===region.id).title],
    [link[1],link[0]],
    ...journey.map(id=>[course(id),'入门 '+id+' · '+lessons[id-1].concept]),
    ...systems.map(id=>[systemPath(id),'系统 '+id+' · '+stages[id-1][0]]),
    ...chapters.map(id=>[advancedPath(id),advanced.find(c=>c[0]===id)[1]]),
    ...frameworks.map(id=>['/docs/frameworks/'+id+'/intro/',(frameworkNames[id]||id)+' · 源码']),
    ...region.modules.filter(id=>!item.modules.includes(id)).map(moduleLink),
  ]);
  courses.delete(next?.path);
  const action = <>
    <span>{next?(item.status==='retry'?'补练':'下一步'):'本境已学完'}</span>
    {title}
    <Icon name="arrow" size={17}/>
  </>;
  return <section className="wd-study" aria-labelledby="wd-objective">
    <div className="wd-objective">
      <div>
        <h2 id="wd-objective"><Icon name="book" size={19}/>{region.place} · 学习目标</h2>
        <p>{item.goal}</p>
      </div>
      {next?.path.startsWith('/world/?realm='+region.id+'&battle=1')
        ?<button type="button" className="wd-next" onClick={()=>start(region.id)}>{action}</button>
        :<Link className="wd-next" to={next?.path ?? (recommended?routeTo(recommended.id):'/progress/')}>{action}</Link>}
    </div>
    <div className="wd-links">
      {item.modules.map(id=>{
        const [path,title] = moduleLink(id);
        return path!==next?.path&&<Link key={path} to={path}>
          {checks[id].done&&<Icon name="check" size={17}/>}{title}{checks[id].done?'（已答对）':''}
        </Link>;
      })}
      {mission&&!missionNext&&<Link className="wd-mission" to={mission.path}>
        <Icon name={evidence[mission.id]?'check':'experiment'} size={17}/>
        {mission.label} · {mission.name}{evidence[mission.id]?'（已通过）':''}
      </Link>}
    </div>
    <ProjectLink realm={region.id}/>
    <EngineerLink realm={region.id}/>
    <ChallengeLink realm={region.id}/>
    <Link className="arl-link" to={'/story/?chapter='+region.id}>师徒同行 · {region.place}来信 <Icon name="arrow" size={15}/></Link>
    {courses.size>0&&<details><summary>更多相关课程与源码</summary>
      <div className="wd-links">
        {Array.from(courses,([path,title])=><Link key={path} to={path}>{title}</Link>)}
      </div>
    </details>}
  </section>;
}
