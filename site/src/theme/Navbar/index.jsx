import React, {useState,useEffect,useRef} from 'react';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {useColorMode} from '@docusaurus/theme-common';
import {Icon,Stamps,repo} from '../../academy/common';

const links=[['/journey/','入门闯关'],['/systems/','系统实战'],['/infra/','工程进阶'],['/map/','知识地图'],['/practice/','框架实践'],['/docs/labs/verl-reissue/','可靠性实验'],['/blog/','技术博客'],['/library/','视频与教材']];
export default function Navbar(){
  const {pathname}=useLocation();
  const base=useBaseUrl('/');
  const active=pathname.slice(base.length-1);
  const {colorMode,setColorMode}=useColorMode();
  const [menu,setMenu]=useState(false);
  const [show,setShow]=useState(false);
  const anchor=useRef();
  useEffect(()=>{setMenu(false);setShow(false);},[pathname]);
  useEffect(()=>{
    if(!menu)return;
    function hide(e){
      if(e.key==='Escape'){setMenu(false);anchor.current?.focus();}
      if(e.type==='pointerdown'&&!e.target.closest('.arl-nav'))setMenu(false);
    }
    document.addEventListener('keydown',hide);
    document.addEventListener('pointerdown',hide);
    return ()=>{document.removeEventListener('keydown',hide);document.removeEventListener('pointerdown',hide);};
  },[menu]);
  // Docusaurus measures .navbar for desktop TOC highlighting on docs and blog pages.
  return <>
    <nav aria-label="主导航" className="navbar arl-nav"><div className="arl-nav-inner">
      <Link to="/" className="arl-brand" aria-label="Agentic RL · 书院首页"><img width="58" height="44" alt="" src={useBaseUrl('/img/mark.svg')}/>Agentic RL</Link>
      <div className={'arl-links'+(menu?' open':'')} id="academy-menu">
        {links.map(([url,text])=><Link key={url} to={url} onClick={()=>setMenu(false)}
          className={active===url||(url!=='/'&&active.startsWith(url))||(url==='/infra/'&&active.startsWith('/docs/advanced/'))||(url==='/practice/'&&active.startsWith('/docs/frameworks/'))?'current':''}>{text}</Link>)}
        <Link to="/" className="mobile-extra">书院首页</Link>
        <a href={repo} className="mobile-extra">GitHub 仓库 ↗</a>
      </div>
      <div className="arl-tools">
        <button className="arl-album" onClick={()=>{setShow(true);setMenu(false);}}><Icon name="seal" size={19}/>我的印谱</button>
        <span className="tool-rule"/>
        <a href={repo} aria-label="GitHub 仓库" className="arl-icon repo-icon"><svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M12 .6C5.6.6.5 5.8.5 12.2c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.25.8-.56v-2.16c-3.23.72-3.9-1.37-3.9-1.37-.53-1.34-1.29-1.69-1.29-1.69-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.19 1.79 1.19 1.04 1.8 2.72 1.28 3.38.98.1-.76.4-1.28.75-1.57-2.58-.29-5.29-1.29-5.29-5.73 0-1.27.45-2.31 1.19-3.12-.12-.29-.52-1.48.11-3.07 0 0 .98-.32 3.19 1.19a11.1 11.1 0 0 1 5.81 0c2.21-1.51 3.19-1.19 3.19-1.19.63 1.59.23 2.78.11 3.07.74.81 1.19 1.85 1.19 3.12 0 4.45-2.72 5.44-5.31 5.73.42.36.79 1.07.79 2.15v3.18c0 .32.21.68.81.56a11.52 11.52 0 0 0 7.86-10.9C23.5 5.8 18.4.6 12 .6Z"/></svg></a>
        <button className="arl-icon arl-light" aria-label="切换明暗主题" onClick={()=>setColorMode(colorMode==='dark'?'light':'dark')}><Icon name="moon"/><Icon name="sun"/></button>
        <button ref={anchor} className="arl-icon nav-menu" aria-label="菜单" aria-controls="academy-menu" aria-expanded={menu} onClick={()=>setMenu(!menu)}><Icon name={menu?'close':'menu'}/></button>
      </div>
    </div></nav>
    {show&&<Stamps onClose={()=>setShow(false)}/>}
  </>;
}
