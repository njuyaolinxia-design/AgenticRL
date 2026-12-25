import {storyPlan} from '../academy/story/route';
import Companion, {StoryBand} from '../academy/story/Companion';
import React,{useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {Icon,pad} from '../academy/common';
import {useCurriculum} from '../academy/useCurriculum';
import {byId,regions} from '../academy/world/regions';
import {equip} from '../academy/world/progress';
import {recordAttempt} from '../academy/learning';
import StudyResult from '../academy/StudyResult';
import {orderForRelic,orderPlan} from '../academy/growth/route';
import {ascent,awards,profileText} from '../academy/growth/profile';
import {buildSkills} from '../academy/growth/skills';
import Adept from '../academy/growth/Adept';
import Skills from '../academy/growth/Skills.jsx';
import Orders from '../academy/growth/Orders.jsx';
import '../academy/growth/Growth.css';

function Character({world,done,graduated}){
  const rank=ascent(world);
  const seal=byId(world.equipped);
  return <header className="cg-character" id="character">
    <div className="cg-portrait">
      <Adept level={world.level} equipped={world.equipped} passed={world.passed.length} merits={done} graduated={graduated}/>
    </div>
    <div className="cg-title">
      <div className="cg-tag"><span>AI Infra 江湖</span>我的修炼者</div>
      <h1 className="arl-brush">{world.level}<small>八境</small></h1>
      <div className="cg-held" aria-live="polite"><Icon name="seal" size={17}/>{seal?'随身 · '+seal.reward:'尚未佩戴法宝'}</div>
      <a className="cg-worn" href="#orders">{done?awards.slice(0,done).map(name=><span key={name}>{name}</span>):'完成首份委托，获得朱砂剑穗'}</a>
      {graduated&&<Link className="cg-key" to="/story/#ending"><Icon name="seal" size={17}/>工坊钥匙</Link>}
    </div>
    <div className="cg-path">
      <b>{rank.label}</b>
      <div className="cg-seals"><span>道印 {world.passed.length}/8</span>
        <div aria-hidden="true">{regions.map((r,i)=><i key={r.id} data-lit={i<world.passed.length}/>)}</div>
      </div>
      <p>{rank.text}</p>
      {world.floor>world.passed.length&&<small>保留旧版称号，按实际道印数继续突破。</small>}
      <Link className="arl-btn" to={rank.path}>{rank.action}<Icon name="arrow" size={17}/></Link>
    </div>
  </header>;
}

function SealMark({index}){
  // Individual brass engravings on the eight seals.
  const marks=[
    'M3 14Q7 11 12 14T21 14M5 18Q8 15 12 18T19 18M12 10V3L7 10Z',
    'M12 2V22M2 12H22M5 5L19 19M19 5L5 19M12 5A7 7 0 1 1 11.99 5Z',
    'M5 10H19L17 18H7ZM9 18L8 21M15 18L16 21M6 6H18M9 3H15',
    'M5 20V7L12 3L19 7V20M9 20V11H15V20M3 9H21',
    'M3 12Q12 -1 21 12Q12 25 3 12ZM9 12A3 3 0 1 1 9 12.01',
    'M5 4H19V20H5ZM9 4V20M12 9H16M12 13H16',
    'M4 10L12 4L20 10ZM6 10L6 18H18V10M3 14H21M3 20H21M12 1V4',
    'M2 18L9 6L14 15L17 9L22 18M5 20H19M15 5L17 3L19 5',
  ];
  return <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
    <path d={marks[index]} stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/></svg>;
}

function Relics({world,plan,initial}){
  const [picked,choose]=useState('');
  const {relics,equipped}=world;
  const r=byId(picked)||initial||byId(equipped)||byId(relics[0])||regions[0];
  const own=relics.includes(r.id),wear=equipped===r.id;
  const order=plan.rows.find(t=>t.id===orderForRelic(r.id).id);
  return <section className="cg-relics" id="relics" aria-labelledby="cg-loot">
    <div className="cg-lead">
      <h2 id="cg-loot">随身法宝 <small>已获 {relics.length}/8</small></h2>
      <span>任选一枚，辅助查错</span>
    </div>
    <div className="cg-pack" role="group" aria-label="查看八件法宝">
      {regions.map((item,i)=>{
        const owns=relics.includes(item.id),on=equipped===item.id;
        return <button type="button" key={item.id} data-seal={item.id} data-owned={owns}
          aria-pressed={r===item} onClick={()=>choose(item.id)}>
          <span><SealMark index={i}/></span><b>{item.reward}</b>
          <small>{on?'佩戴中':owns?'已获得':item.place}</small>
        </button>;
      })}
    </div>
    <div className="cg-preview" aria-live="polite">
      <div>
        <b>{r.reward} · {own?wear?'佩戴中':'可佩戴':r.place+'还差 '+(r.moves.length-world.scores[r.id])+' 招'}</b>
        <p>在「{order.title}」中可{order.tools[r.id]}。{order.locked?'这份委托暂未解锁。':''}</p>
      </div>
      <div className="cg-actions">
        {own?<button type="button" className="arl-btn" data-wear={r.id} onClick={()=>equip(wear?'':r.id)}>
          {wear?'卸下':equipped?'换上':'佩戴'}{r.reward}</button>:
          <Link className="arl-btn" to={'/world/?realm='+r.id+'&battle=1'}>挑战{r.spirit}</Link>}
        <Link className="arl-link" to={order.path}>{order.locked?'看解锁条件':'去做委托'}<Icon name="arrow" size={16}/></Link>
      </div>
    </div>
  </section>;
}

function Workshop({world,plan,order}){
  const [fresh,show]=useState(null);
  const {equipped,relics}=world;
  function submit(ok,message){
    if(order.locked)return;
    recordAttempt('order',order.id,ok,message);
    show({ok,first:ok&&!order.done});
  }
  return <div className="cg-bench">
    {order.locked?<div className="cg-lock">
      <h3>{order.title} · 待解锁</h3>
      <p>{order.hint}</p>
      <b>先完成「{order.prior.title}」即可解锁。</b>
      <p>已经在别处学过？{order.alternatives}，也能直接接单。</p>
      <Link className="arl-btn" to={order.prior.path}>去做上一份委托<Icon name="arrow" size={16}/></Link>
    </div>:<>
      <h3>{order.title}</h3>
      <div className="cg-assist">
        <div><strong>本单可用的法宝</strong> <span>不佩戴也能完成</span></div>
        <div className="cg-tools">{Object.keys(order.tools).map(id=>{
          const r=byId(id);
          if(!relics.includes(id))return <Link key={id} to={'/world/?realm='+id}>{r.reward} · 去获取</Link>;
          return <button type="button" key={id} onClick={()=>equip(id===equipped?'':id)} data-tool={id} aria-pressed={id===equipped}>
            {r.reward}{id===equipped?' · 已佩戴':' · 佩戴'}</button>;
        })}</div>
      </div>
      <Orders id={order.id} equipped={equipped} onResult={submit} onRestart={()=>show(null)}/>
      <Companion stage="work" activity={'orders.'+order.id} help={fresh?.ok===false}/>
      {fresh&&<div className="cg-return" role="status">
        <div>
          {fresh.first&&<strong>获得{awards[plan.done-1]} · 已穿戴</strong>}
          <StudyResult item={'orders.'+order.id}/>
        </div>
        <div className="cg-actions">
          {fresh.ok?<a className="arl-link" href="#character">查看角色</a>:<Link to={order.guide}>回看讲解</Link>}
          {fresh.ok&&plan.next?<Link className="arl-btn" to={plan.next.path}>接下一单<Icon name="arrow" size={15}/></Link>:
            <Link className="arl-link" to="/progress/#growth">回修炼手记<Icon name="arrow" size={15}/></Link>}
        </div>
      </div>}
      {!fresh&&order.record&&<p className="cg-prior">上次提交 · {order.record.message||order.record.proof} <StudyResult item={'orders.'+order.id}/></p>}
    </>}
  </div>;
}

// Preserve the current assignment after a submission, even when the next one unlocks.
function Board({world,plan,requested}){
  const [initial]=useState(plan.next?.id||'receipt');
  const order=plan.rows.find(t=>t.id===requested)||plan.rows.find(t=>t.id===initial);
  return <section id="orders" className="cg-board" aria-labelledby="cg-jobs">
    <div className="cg-lead">
      <h2 id="cg-jobs">实战委托 <small>已通过 {plan.done}/3</small></h2>
      <Link to="/progress/#growth">手记明细 <Icon name="arrow" size={16}/></Link>
    </div>
    <p>接手加法工坊的三件事。每通过一份新委托，角色就会添一件配饰。同一份可以换题重练。</p>
    <nav className="cg-jobs" aria-label="选择实战委托">
      {plan.rows.map(t=><Link key={t.id} to={t.path} data-job={t.id} aria-current={t===order?'step':undefined}>
        <span>{pad(t.number)}<small>{t.status}</small></span><b>{t.label}</b></Link>)}
    </nav>
    <Workshop key={order.id} {...{world,plan,order}}/>
  </section>;
}

export default function Growth(){
  const model=useCurriculum();
  const {world,saved,temporary}=model;
  const here=useLocation();
  const browser=useIsBrowser();
  const query=new URLSearchParams(browser?here.search:'');
  const initial=byId(query.get('relic'));
  const anchors=useBrokenLinks();
  for(const id of ['character','skills','orders','relics'])anchors.collectAnchor(id);
  const plan=orderPlan(saved,world);
  const skills=buildSkills(model,saved,plan.rows);
  const total=skills.reduce((n,r)=>n+r.total,0);
  const done=skills.reduce((n,r)=>n+r.done,0);
  function download(){
    const base=window.location.href.split('/growth/')[0];
    const blob=new Blob([profileText(world,skills,plan,base)],{type:'text/markdown;charset=utf-8'});
    const a=document.createElement('a');
    a.download='ai-infra-wendao-growth.md';
    a.href=URL.createObjectURL(blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  return <Layout title="修炼者成长" description="在 AI Infra 江湖查看境界与六项 RL Infra 工程能力，佩戴八境法宝，完成三份实战委托。">
    <main className="arl-wrap cg-page">
      <nav className="cg-shortcuts" aria-label="修炼者成长">
        <b>修炼者成长</b>
        <a href="#relics">法宝 {world.relics.length}/8</a>
        <a href="#orders">委托 {plan.done}/3</a>
        <a href="#skills">能力 {done}/{total}</a>
      </nav>
      {temporary&&browser&&<p role="alert">浏览器存储不可用，刷新后可能丢失本次记录。</p>}
      <Character world={world} done={plan.done} graduated={storyPlan(saved,world).complete}/>
      <StoryBand {...{saved,world}}/>
      <Relics key={initial?.id||'bag'} {...{world,plan,initial}}/>
      <Board key={browser?'ready':'static'} {...{world,plan}} requested={query.get('order')}/>
      <Skills skills={skills}/>
      <div className="cg-export">
        <div><b>我的修炼记录</b><p>记录保存在本浏览器。导出六项能力的练习清单、委托结果和复习链接。</p></div>
        <button type="button" className="arl-btn" onClick={download}>下载记录 <Icon name="book" size={16}/></button>
        <Link className="arl-link" to="/progress/">回修炼手记 <Icon name="arrow" size={16}/></Link>
      </div>
    </main>
  </Layout>;
}
