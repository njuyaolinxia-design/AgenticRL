import React,{useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Dialog,Icon} from './common';
import {glossary,normalizeTerm,matchesTerm} from './glossary';
import './GlossaryDrawer.css';

// Mounted on demand. The native dialog keeps focus here and lets Escape
// return readers to their lesson without replacing history or lab state.
export default function GlossaryDrawer({onClose,ids=[]}){
  const [search,setSearch]=useState('');
  const field=useRef(null),list=useRef(null);
  const query=normalizeTerm(search);
  const local=ids.map(key=>glossary[key]).filter(Boolean);
  const all=Object.values(glossary);
  const terms=query?all.filter(t=>matchesTerm(t,query)):local.concat(all.filter(t=>!local.includes(t)));
  function change(value){
    setSearch(value);
    if(list.current)list.current.scrollTop=0;
  }
  return createPortal(<Dialog title="术语词典" onClose={onClose}>
    <div className="focus-dictionary">
      <h2>术语词典</h2>
      <label className="fd-search">
        <Icon name="search" size={18}/>
        <input ref={field} type="search" value={search} aria-label="查找术语" placeholder="输入中文、英文或缩写"
          onKeyDown={e=>{
            // Search inputs otherwise consume the first Escape to erase text.
            if(e.key==='Escape'&&!e.nativeEvent.isComposing){e.preventDefault();onClose();}
          }}
          onChange={e=>change(e.target.value)}/>
      </label>
      <div className="fd-summary" role="status">
        <span>{query?'找到 '+terms.length+' 个术语':local.length?'本课 '+local.length+' 个词排在最前':'共 '+all.length+' 个术语'}</span>
        {search&&<button type="button" onClick={()=>{change('');field.current.focus();}}>清空搜索</button>}
      </div>
      <div className="fd-terms" ref={list} role="region" aria-label="释义和例子" tabIndex={0}>
        {!terms.length&&<p>换个短词试试，例如「动作」或「GPU」。</p>}
        {terms.map(term=><article key={term.id}>
          <h3>{term.label} <small lang="en">{term.english}</small></h3>
          <p>{term.definition}</p>
          <p className="fd-example">{term.example}</p>
        </article>)}
      </div>
    </div>
  </Dialog>,document.body);
}
