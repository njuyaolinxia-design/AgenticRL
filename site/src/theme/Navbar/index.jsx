import React, {useState,useEffect,useRef} from 'react';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {useColorMode} from '@docusaurus/theme-common';
import {Icon,Stamps,repo} from '../../academy/common';
import brand from '../../../brand.cjs';
import './navigation.css';

const sections=[
  {id:'nav-learn', label:'学习路径', links:[
    {to:'/?guide=1', label:'新手指南', hint:'第一次来，先试三个小任务', icon:'book'},
    {to:'/volume/', label:'第一卷 · 山河问道', hint:'跟着小船搭一套 RL 训练系统', icon:'experiment'},
    {to:'/tutor/', label:'智能师父 · 砚舟答疑', hint:'问概念、查错题、安排今天的练习', icon:'book'},
    {to:'/story/', label:'师徒同行 · 八境来信', hint:'从问津渡开始，一路学到接手工坊', icon:'book'},
    {to:'/journey/', label:'入门六关', hint:'零基础，跟着小船学原理', icon:'compass', related:['/crossing/','/docs/start/']},
    {to:'/world/', label:brand.worldName, hint:'八境历练 · 用闯关检验所学', icon:'map'},
    {to:'/growth/', label:'修炼者成长', hint:'佩戴法宝，做委托，查看工程能力', icon:'seal'},
    {to:'/progress/', label:'修炼手记 · 薄弱点与推荐', icon:'book'},
    {to:'/systems/', label:'系统实战', icon:'cube'},
    {to:'/infra/', label:'工程进阶', icon:'experiment', related:['/docs/advanced/']},
  ]},
  {id:'nav-practice', label:'框架与实验', links:[
    {to:'/projects/verl/', label:'verl 综合实战', hint:'从源码到训练一个加法助手', icon:'cube'},
    {to:'/engineer/', label:'RL Infra 工程师路线', hint:'从故障工单到架构设计', icon:'compass'},
    {to:'/challenge/', label:'工程师独立挑战', hint:'看日志、做实验、交修复方案', icon:'search'},
    {to:'/practice/', label:'框架实践', icon:'cube', related:['/docs/frameworks/']},
    {to:'/docs/labs/verl-reissue/', label:'可靠性实验', icon:'experiment'},
  ]},
  {to:'/map/', label:'知识地图', icon:'map'},
  {id:'nav-read', label:'资料与博客', links:[
    {to:'/blog/', label:'问道手记 · 技术博客', icon:'book'},
    {to:'/glossary/', label:'术语词典', icon:'search'},
    {to:'/library/', label:'视频与教材', icon:'compass'},
  ]},
];

// Ordinary disclosure buttons keep every destination a link with native Tab navigation.
function NavGroup({section,isCurrent,expanded,setExpanded}){
  const {id,label,links}=section;
  const open=expanded===id;
  const panel=useRef(null);
  function move(e){
    if(expanded==='academy-menu'||!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const delta=e.key==='ArrowDown'?1:-1;
    const entries=[...panel.current.querySelectorAll('a')];
    const current=entries.indexOf(e.target);
    const next=current<0?(delta>0?0:entries.length-1):(current+delta+entries.length)%entries.length;
    if(!open)setExpanded(id);
    requestAnimationFrame(()=>entries[next].focus());
  }
  return <div className="nav-group" onKeyDown={move}>
    <button type="button" className={'nav-root nav-trigger'+(links.some(isCurrent)?' current':'')}
      aria-controls={id} aria-expanded={open} onClick={()=>setExpanded(open?null:id)}>
      {label}<Icon name="chevron" size={15}/>
    </button>
    <span className="nav-caption" aria-hidden="true">{label}</span>
    <div id={id} ref={panel} className="nav-panel" role="group" aria-label={label}>
      {links.map(item=><Link key={item.to} to={item.to} className={isCurrent(item)?'current':''}
        aria-current={isCurrent(item)?'location':undefined} onClick={()=>setExpanded(null)}>
        <Icon name={item.icon} size={17}/>{item.hint?<span>{item.label}<small>{item.hint}</small></span>:item.label}
      </Link>)}
    </div>
  </div>;
}

export default function Navbar(){
  const {pathname}=useLocation();
  const base=useBaseUrl('/');
  const active=pathname.slice(base.length-1);
  const {colorMode,setColorMode}=useColorMode();
  const [expanded,setExpanded]=useState(null);
  const menu=expanded==='academy-menu';
  const [show,setShow]=useState(false);
  const isCurrent=({to,related=[]})=>[to,...related].some(path=>active.startsWith(path));
  useEffect(()=>{setExpanded(null);setShow(false);},[pathname]);
  useEffect(()=>{
    if(!expanded)return;
    const trigger=document.querySelector('.arl-nav [aria-controls="'+expanded+'"]');
    const panel=document.getElementById(expanded);
    const desktop=window.matchMedia('(min-width: 931px)');
    const close=()=>setExpanded(null);
    function outside(e){
      if(!panel.contains(e.target)&&!trigger.contains(e.target))close();
    }
    function escape(e){
      if(e.key!=='Escape')return;
      close();
      trigger.focus();
    }
    document.addEventListener('keydown',escape);
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    desktop.addEventListener('change',close);
    return ()=>{
      document.removeEventListener('keydown',escape);
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('focusin',outside);
      desktop.removeEventListener('change',close);
    };
  },[expanded]);
  // Docusaurus measures .navbar for desktop TOC highlighting on docs and blog pages.
  return <>
    <nav aria-label="主导航" className="navbar arl-nav"><div className="arl-nav-inner">
      <Link to="/" className="arl-brand" aria-label={brand.siteName+' · 首页'}><img width="58" height="44" alt="" src={useBaseUrl('/img/mark.svg')}/><span>{brand.siteName}</span></Link>
      <div className={'arl-links'+(menu?' open':'')} id="academy-menu">
        {sections.map(section=>section.links?
          <NavGroup key={section.id} {...{section,isCurrent,expanded,setExpanded}}/>:
          <Link key={section.to} to={section.to} onClick={()=>setExpanded(null)}
            aria-current={isCurrent(section)?'page':undefined} className={'nav-root'+(isCurrent(section)?' current':'')}>
            <Icon name={section.icon} size={17}/>{section.label}
          </Link>)}
        <div className="nav-aux">
          <Link to="/" onClick={()=>setExpanded(null)}>返回首页</Link>
          <a href={repo}>GitHub 仓库 <Icon name="external" size={15}/></a>
        </div>
      </div>
      <div className="arl-tools">
        <button className="arl-album" onClick={()=>{setShow(true);setExpanded(null);}}><Icon name="seal" size={19}/>我的印谱</button>
        <span className="tool-rule"/>
        <a href={repo} aria-label="GitHub 仓库" className="arl-icon repo-icon"><svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M12 .6C5.6.6.5 5.8.5 12.2c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.25.8-.56v-2.16c-3.23.72-3.9-1.37-3.9-1.37-.53-1.34-1.29-1.69-1.29-1.69-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.19 1.79 1.19 1.04 1.8 2.72 1.28 3.38.98.1-.76.4-1.28.75-1.57-2.58-.29-5.29-1.29-5.29-5.73 0-1.27.45-2.31 1.19-3.12-.12-.29-.52-1.48.11-3.07 0 0 .98-.32 3.19 1.19a11.1 11.1 0 0 1 5.81 0c2.21-1.51 3.19-1.19 3.19-1.19.63 1.59.23 2.78.11 3.07.74.81 1.19 1.85 1.19 3.12 0 4.45-2.72 5.44-5.31 5.73.42.36.79 1.07.79 2.15v3.18c0 .32.21.68.81.56a11.52 11.52 0 0 0 7.86-10.9C23.5 5.8 18.4.6 12 .6Z"/></svg></a>
        <button className="arl-icon arl-light" aria-label="切换明暗主题" onClick={()=>setColorMode(colorMode==='dark'?'light':'dark')}><Icon name="moon"/><Icon name="sun"/></button>
        <button className="arl-icon nav-menu" aria-label="菜单" aria-controls="academy-menu" aria-expanded={menu}
          onClick={e=>{
            setExpanded(menu?null:'academy-menu');
            if(!menu&&e.detail===0)requestAnimationFrame(()=>document.querySelector('#academy-menu.open a')?.focus());
          }}><Icon name={menu?'close':'menu'}/></button>
      </div>
    </div></nav>
    {show&&<Stamps onClose={()=>setShow(false)}/>}
  </>;
}
