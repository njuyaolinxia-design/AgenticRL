import React from 'react';
import Link from '@docusaurus/Link';
import {Icon} from './common';
import {explain} from '../components/explainSections';

export function Worked({example}) {
  return <figure className="worked">
    <figcaption>{example.title}</figcaption>
    <div className="scroll-table" tabIndex={0} role="region" aria-label={example.title}>
      <table><thead><tr>{example.columns.map((c,i)=><th key={i} scope="col">{c}</th>)}</tr></thead>
      <tbody>{example.rows.map((r,i)=><tr key={i}>{r.map((v,k)=>k?<td key={k}>{v}</td>:<th key={k} scope="row">{v}</th>)}</tr>)}</tbody></table>
    </div>
    <p>{explain(example.explain,new Set(['grpo','ppo']))}</p>
  </figure>;
}

export function Pause({item,kind='辨一辨'}){
  return <details className="recall">
    <summary><span>{kind}</span>{item.prompt||item.question}<Icon name="chevron" size={17}/></summary>
    <div>{item.answer}</div>
  </details>;
}

export function Further({refs}){
  return <section className="more-study">
    <div className="read-next"><h2>课后选读</h2><Link to="/library/">视频与教材 <Icon name="arrow" size={15}/></Link></div>
    {refs.map((r,n)=><div key={n}><a href={r.href} target="_blank" rel="noreferrer">{r.label} ↗</a><p>{r.focus}</p></div>)}
  </section>;
}

export function slider(label, value, set, min, max, unit='', step=1){
  return <label className="tune"><span>{label}<output>{value}{unit}</output></span>
    <input aria-label={label} type="range" value={value} min={min} max={max} step={step} onChange={e=>set(Number(e.target.value))}/>
  </label>;
}

export function Options({values,value,set,label}){
  return <div role="group" aria-label={label} className="pick-row">{values.map(([x,txt])=><button key={txt} type="button" aria-pressed={value===x} onClick={()=>set(x)}>{txt}</button>)}</div>;
}
