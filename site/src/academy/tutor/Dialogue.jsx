import React,{useEffect,useRef,useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon} from '../common';
import {chapterById} from '../story/route';
import Mentor from '../story/Mentor';
import Practice,{launch} from './Practice';
import {opening,correction,intent,special,promptFor} from './coaching';
import {calculate} from './arithmetic';
import {answer} from './answers';
import {modelInfo,generate,release} from './generator';

const samples={
  ferry:'奖励是 0，代表做错了吗？',mill:'为什么队列越来越长？',kiln:'显存不够怎么办？',
  gate:'版本差怎么算？',lake:'GRPO 里缺分能填零吗？',bamboo:'工具回信乱序怎么办？',
  tower:'存下来的轨迹为什么还得重跑？',peak:'怎么比较有效吞吐？',
};
function Message({item}){
  return <div className="yt-turn">
    {item.question&&<div className="yt-user">{item.question}</div>}
    <article className="yt-letter">
      <b>{item.title}</b>
      <p>{item.text}</p>
      {item.link&&<Link to={item.link}>{item.label||'翻开对应的课'} <Icon name="arrow" size={15}/></Link>}
      {item.generated&&<div className="yt-extra">
        <small>本机模型补充 · 可能出错，请对照课文验证</small>
        <p>{item.generated}</p>
      </div>}
      {item.notice&&<small className="yt-alert">{item.notice}</small>}
    </article>
  </div>;
}
const askDrill='给我出一道题';
const askMiss='我错在哪？';
const askPlan='今天怎么练？';

export default function Dialogue({plan,first,minutes,setMinutes,pick}){
  const [greeting]=useState(()=>opening(first));
  const [turns,set]=useState([]);
  const [input,write]=useState('');
  const [practice,choose]=useState(()=>first.exercise?launch(first.exercise.id,first.saved):null);
  const [feedback,remember]=useState(null);
  const [local,enable]=useState(false);
  const [busy,status]=useState('');
  const [partial,stream]=useState('');
  const [mood,pose]=useState('talk');
  const active=useRef(null);
  const log=useRef(null);
  const dialog=useRef(null);
  const settings=useRef(null);
  const {row,errors}=plan;
  const latest=turns.at(-1);
  const source=latest||greeting;
  const chapter=chapterById(source.realm)||row;
  const restart=()=>{dialog.current?.scrollIntoView({block:'start'});};
  useEffect(()=>()=>{active.current?.abort();release();},[]);
  useEffect(()=>{
    if(!turns.length){if(log.current)log.current.scrollTop=0;return;}
    const el=log.current;
    if(el&&el.lastElementChild)el.scrollTop=el.lastElementChild.offsetTop-10;
  },[turns]);
  useEffect(()=>{if(partial&&log.current)log.current.scrollTop=log.current.scrollHeight;},[partial]);
  function append(item){
    set(old=>[...old.slice(-11),item]);
  }
  function change(id,seed){
    const info=launch(id,plan.saved);
    pick(info.realm);
    remember(null);
    choose(seed===undefined?info:{...info,seed});
  }
  function drillFor(text){
    const level=/难一点|工程|实战|提高|进阶/.test(text)?3:/简单|基础|入门/.test(text)?1:/手算|算一算/.test(text)?2:plan.level;
    const related=answer(text,{realm:chapter.id,level});
    const id=related.unknown||text===askDrill?chapter.id:related.realm;
    const retry=plan.errors.find(t=>t.group==='drills'&&t.topic===id);
    const target=(retry&&text===askDrill)?retry.id:id+'.'+(id===row.id||/手算|难一点|工程|进阶|实战/.test(text)?level:1);
    append({question:text,title:'开一张练习卷',realm:id,text:'从'+chapterById(id).region.place+'的场景开始。先独立想一想，需要时再看提示。'});
    const other=practice&&/换|再来/.test(text)&&(practice.realm+'.'+practice.level)===target;
    change(target,other?(practice.seed+1)%1000000:undefined);
  }
  async function ask(raw){
    const question=raw.trim().slice(0,380);
    if(!question||active.current)return;
    write('');
    const computed=calculate(question);
    const kind=computed?'calculation':intent(question);
    if(kind==='exercise'){drillFor(question);return;}
    const n=Number(question.match(/(30|15|5)\s*分钟/)?.[1])||minutes;
    if(kind==='plan')setMinutes(n);
    let item;
    if(computed)item={...computed,link:computed.path};
    else if(feedback&&kind==='mistake'&&!feedback.ok){
      item={title:feedback.title,text:feedback.question+'\n'+feedback.text+'\n'+feedback.hint,realm:feedback.realm};
    }else if(kind!=='lesson'){
      item=special(kind,plan,n);
    }else{
      const focused=source.focus||(!latest&&first.focus);
      const seed=promptFor(focused);
      const topic=source.topic||(seed&&answer(seed,{realm:chapter.id}).topic);
      const res=answer(question,{realm:chapter.id,level:plan.level,topic,turn:turns.length});
      item={title:res.title,text:res.text,topic:res.topic,realm:res.realm,link:res.path,follow:res.follow};
    }
    if(chapterById(item.realm))pick(item.realm);
    item={...item,question};
    append(item);
    pose(item.focus?.wrong?'think':'talk');
    if(practice){choose(null);restart();}
    if(!local||kind!=='lesson')return;
    // A generated supplement is never the grader or the source of a link.
    const controller=new AbortController();
    active.current=controller;
    const {signal}=controller;
    status('准备本机模型…');
    const history=turns.slice(-2).flatMap(t=>[
      {role:'user',content:t.question},{role:'assistant',content:t.generated||t.text}]);
    const current=plan.story.rows.find(c=>c.id===item.realm)||row;
    const context=[current.region.place+'已完成 '+current.done+'/5 步。',item.text,
      plan.focus?.wrong&&plan.focus.topic===item.realm?correction(plan.focus):''].join('\n');
    const finish=patch=>set(old=>old.map(t=>t===item?{...t,...patch}:t));
    try{
      const generated=await generate({question,history,context,signal,onProgress:status,onText:stream});
      if(!signal.aborted)finish({generated});
    }catch(error){
      enable(false);
      finish({notice:signal.aborted?'已停止。仍可继续用课程答疑。':'本机生成暂不可用，已切回课程答疑。'+String(error.message||'').slice(0,100)});
    }finally{
      if(active.current===controller){active.current=null;status('');stream('');}
    }
  }
  function clear(){
    active.current?.abort();active.current=null;status('');stream('');
    set([]);write('');remember(null);choose(null);pose('talk');pick(first.row.id);
  }
  const follow=source.follow?.length?source.follow:[samples[chapter.id],'换个例子讲'];
  const suggestions=[...new Set([...(errors.length?[askMiss]:[]),...follow.slice(0,2)])];
  return <section className="yt-dialogue" id="talk" ref={dialog} aria-label="向砚舟师父提问">
    <div className="yt-chat">
      <div className="yt-banner">
        <div className="yt-avatar"><Mentor mood={busy?'think':mood}/></div>
        <div><b>砚舟师父</b><small>{row.region.place} · {row.region.skill}</small></div>
        <button type="button" className="yt-clear" onClick={clear} disabled={!turns.length&&!practice&&!input}>清空对话</button>
      </div>
      <div className="yt-log" role="log" ref={log} aria-label="对话记录" tabIndex={0} aria-live="polite">
        <Message item={greeting}/>
        {turns.map((t,i)=><Message key={i} item={t}/>)}
        {partial&&<div className="yt-extra"><small>本机模型正在补充</small><p>{partial}</p></div>}
      </div>
      {busy&&<div className="yt-busy"><span role="status">{busy}</span><button type="button" onClick={()=>active.current?.abort()}>停止</button></div>}
      <div className="yt-compose">
        <div className="yt-suggestions">{suggestions.map(t=>
          <button type="button" key={t} disabled={!!busy} onClick={()=>ask(t)}>{t}</button>)}</div>
        <form onSubmit={e=>{e.preventDefault();ask(input);}}>
          <textarea name="ask" rows="2" maxLength={380} value={input} onChange={e=>write(e.target.value)}
            placeholder="用自己的话问，或接着追问…" aria-label="向师父提问"
            onKeyDown={e=>{
              if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.keyCode!==229){
                e.preventDefault();ask(input);
              }
            }}/>
          <button type="submit" disabled={!input.trim()||!!busy} aria-label="发送问题">发送 <Icon name="arrow" size={16}/></button>
        </form>
        <div className="yt-shortcuts">
          <button type="button" disabled={!!busy} data-action="drill" onClick={()=>ask(askDrill)}>出一道题</button>
          <button type="button" disabled={!!busy} data-action="plan" onClick={()=>ask(askPlan)}>今天怎么练</button>
          <button type="button" disabled={!!busy} data-action="status" onClick={()=>ask('我的进度')}>看学情</button>
          <a href="#plan" className="yt-skip">任务 ↓</a>
        </div>
      </div>
    </div>
    {practice&&<Practice key={practice.realm+practice.level+'.'+practice.seed} info={practice} change={change}
      close={()=>{choose(null);restart();}} onFeedback={f=>{remember(f);pose(f.ok?'smile':'think');}}/>}
    <details ref={settings} className="yt-model">
      <summary>{local?'本机模型已开启 · 管理':'课程答疑中 · 可选本机 AI'}</summary>
      <p>课程答疑结合本站教材和手记，即时查找解释、辨认错题、安排任务。对话仅保留在本页，最近 12 轮可回看。请勿输入密钥或个人信息。</p>
      <p>想多听一种讲法，可用 {modelInfo.name} 在设备上生成补充说明。首次提问需从 {modelInfo.source} 下载{modelInfo.size} 的模型与运行库，建议使用电脑和稳定网络，预留约 3 GB 以上可用内存。首答可能需要较长时间。你的提问和手记不会随下载发送。模型可能出错，评分以课程题解为准。</p>
      <button type="button" className="arl-link" disabled={!!busy} aria-pressed={local}
        onClick={()=>{if(local)release();enable(!local);settings.current.open=false;}}>
        {local?'关闭模型，释放内存':'同意按需下载，启用本机模型'}</button>
    </details>
  </section>;
}
