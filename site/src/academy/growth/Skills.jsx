import React,{useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon} from '../common';
import './Skills.css';

const motifs={
  decision:'M3 15h22l-4 6H8Zm8 0V4l9 8h-9M4 24q3-2 6 0t6 0t6 0',
  reward:'M14 3v21M9 24h10M5 8l18-3M6 8l-4 9h8L6 8m-4 9q4 5 8 0m12-11-4 9h8l-4-9m-4 9q4 5 8 0',
  tools:'M6 23V6a3 3 0 0 1 6 0v2H6m3-5h11q3 0 3 3v15M10 12h9m-9 4h5M4 21h14q0 4 3 4H7q-3 0-3-4m17 4q2 0 2-4',
  capacity:'M6 6h16v16H6zM10 10h8v8h-8zm0-8v4m4-4v4m4-4v4m-8 16v4m4-4v4m4-4v4M2 10h4m-4 4h4m-4 4h4m16-8h4m-4 4h4m-4 4h4',
  schedule:'M2 11h6v6H2zm18-8h6v6h-6zm0 16h6v6h-6zM8 14h5m7-8h-3q-4 0-4 4v8q0 4 4 4h3',
  recovery:'M4 10V4m0 6h6m-6 0a10.5 10.5 0 1 1 0 8m10-10v7l5 3',
};
function Glyph({id}){
  return <svg viewBox="0 0 28 28" className="gs-glyph" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={motifs[id]}/></svg>;
}

function Evidence({step}){
  const {id,title,label,path,locked,done,retry,note,solo}=step;
  const status=locked?'看解锁条件':retry?done?'曾通过 · 待订正':'待订正':done?solo?'独立通过':'已完成':'去练习';
  return <li>
    <Link to={path} data-evidence={id} data-retry={retry} data-done={done}>
      <span><small>{label}</small><span>{title}</span>{note&&<small>{note}</small>}</span>
      <b>{status}<Icon name={retry?'refresh':done?'check':'arrow'} size={15}/></b>
    </Link>
  </li>;
}

// A retained achievement can also need correction. Show it just once.
function Skill({skill}){
  const {id,title,goal,done,total,retries,steps}=skill;
  const [pending,filter]=useState(false);
  const todo=steps.filter(s=>s.retry||!s.done);
  const visible=pending&&todo.length?todo:steps;
  const summary=todo.length?retries?'待办含订正和未完成项':'还差 '+(total-done)+' 项':'已全部完成，可随时重练';
  const missed=visible.filter(s=>s.retry);
  const rest=visible.filter(s=>!s.retry);
  return <details className="gs-row" data-skill={id}>
    <summary>
      <Glyph id={id}/>
      <span className="gs-label"><b>{title}</b><span>{goal}</span></span>
      <span className="gs-scale" aria-hidden="true">
        {steps.map(s=><i key={s.id} data-done={s.done} data-retry={s.retry}/>)}
      </span>
      <span className="gs-count"><span>完成 <b>{done}</b> / {total}</span>
        {!!retries&&<span>{retries} 项待订正</span>}
      </span>
      <Icon name="chevron" size={18}/>
    </summary>
    <div className="gs-open">
      <div className="gs-top">
        <span>{summary}</span>
        {todo.length>0&&todo.length<total&&<button type="button" aria-pressed={pending} onClick={()=>filter(!pending)}>
          <Icon name="check" size={15}/>只看待办 {todo.length}
        </button>}
      </div>
      <ul>{[...missed,...rest].map(s=><Evidence key={s.id} step={s}/>)}</ul>
    </div>
  </details>;
}

export default function Skills({skills}){
  const count=skills.reduce((n,s)=>n+s.done,0);
  const total=skills.reduce((n,s)=>n+s.total,0);
  return <section className="gs-skills" id="skills" aria-labelledby="gs-heading">
    <div className="gs-title"><h2 id="gs-heading">能力与证据</h2><span>已完成 {count} / {total} 项</span></div>
    <p>每格对应一项练习。绿色表示完成，红线提醒订正。展开可查看记录或补练。</p>
    <div className="gs-chart">{skills.map(skill=><Skill key={skill.id} skill={skill}/>)}</div>
    <p className="gs-help">每项只计一次。知识自测看最近一次答案。通关、考核和实战会保留通过记录，重练出错时另标待订正。</p>
  </section>;
}
