import React,{useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import {termQuestions} from './termQuestions';
import {moduleQuiz} from './moduleQuiz';
import {lessons} from './lessons';
import {recordAttempt} from './learning';

// Only review previously solved items here. First clears, framework checks
// and battles stay with the original exercise and its own progression rules.
function card(task){
  if(task.group==='terms'&&task.record.correct>0)return termQuestions[task.id];
  if(task.group==='modules'&&task.record.correct>0)return moduleQuiz[task.id.slice(1)];
  if(task.group==='quizzes'&&task.cleared){
    const [lesson,index]=task.id.split('.');
    return lessons[Number(lesson.slice(1))-1]?.questions[index];
  }
}
export default function QuickReview({due}){
  const [round,setRound]=useState(null);
  const title=useRef(null);
  const available=due.filter(card);
  function advance(next){
    setRound(next);
    requestAnimationFrame(()=>title.current?.focus({preventScroll:true}));
  }
  function start(){
    const tasks=available.slice(0,3).map(task=>{
      const q=card(task);
      const order=q.choices.map((_,i)=>i);
      for(let i=order.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [order[i],order[j]]=[order[j],order[i]];
      }
      return {task,q,order};
    });
    advance({tasks,index:0,pick:null,correct:0});
  }
  if(!round&&!available.length)return null;
  const row=round?.tasks[round.index];
  function answer(i){
    if(round.pick!==null)return;
    const ok=i===row.q.correct;
    recordAttempt({terms:'term',quizzes:'quiz',modules:'module'}[row.task.group],row.task.id,ok,{choice:i});
    setRound({...round,pick:i,correct:round.correct+Number(ok)});
  }
  const picked=row&&round.pick!==null;
  const ok=picked&&round.pick===row.q.correct;
  const label=x=>x.text||x;
  const reason=i=>row.q.feedback?.[i]||row.q.choices[i].reason;
  return <section className="ct-drill" aria-label="快速温习">
    {!row?<div className="ct-start">
      <div><strong ref={title} tabIndex={-1}>{round?'本组答对 '+round.correct+' / '+round.tasks.length+' 题':'快速温习'}</strong>
        <p>{round&&round.correct<round.tasks.length?'答错的题已保留，点下方原题回顾。':
          available.length?'每组最多三题。点选答案就能看解释，只记录答过的题。':'本轮已完成。'}</p>
      </div>
      {available.length>0&&<button type="button" className="arl-btn" onClick={start}>
        {round?'再练一组':'开始温习'} · {Math.min(3,available.length)} 题</button>}
    </div>:<>
      <div className="ct-start"><b>温习 {round.index+1} / {round.tasks.length}</b>
        <button type="button" className="arl-link" onClick={()=>advance(null)}>收起</button></div>
      <small>{row.task.title}</small>
      <h4 ref={title} tabIndex={-1}>{row.q.prompt}</h4>
      {row.order.map(i=><button className="ct-answer" type="button" key={i}
        onClick={()=>answer(i)} disabled={picked} data-hit={picked?(row.q.correct===i?'yes':round.pick===i?'no':undefined):undefined}>
        {picked&&row.q.correct===i?'正确 · ':picked&&round.pick===i?'你选了 · ':''}{label(row.q.choices[i])}
      </button>)}
      {picked&&<div role="status">
        <p><b>{ok?'答对了。':'再看一下。'}</b>{row.q.reason||reason(round.pick)}</p>
        {!ok&&!row.q.reason&&<p>{reason(row.q.correct)}</p>}
        <div className="ct-start"><Link to={row.task.guide}>回看知识点 →</Link>
          <button type="button" className="arl-btn" onClick={()=>advance({...round,index:round.index+1,pick:null})}>
            {round.index+1<round.tasks.length?'下一题':'查看本组结果'}</button></div>
      </div>}
    </>}
  </section>;
}
