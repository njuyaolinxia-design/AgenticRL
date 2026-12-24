import React from 'react';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {Icon,numerals} from '../common';
import {useCurriculum} from '../useCurriculum';
import {chapterById,storyPlan} from './route';
import './Companion.css';

// Mentor links are explicit. A learner who arrived via ordinary navigation
// keeps the existing controls, with no floating overlay or scroll tracking.
export default function Companion({stage,activity,help=false,onStart}){
  const {search}=useLocation();
  const ready=useIsBrowser();
  const chapter=chapterById(new URLSearchParams(ready?search:'').get('mentor'));
  if(!chapter)return null;
  const expected=stage==='lab'?chapter.lab:stage==='work'?chapter.work.group+'.'+chapter.work.key:chapter.id;
  if(activity!==expected)return null;
  return <Advice {...{stage,chapter,help,onStart}}/>;
}

function Advice({stage,chapter,help,onStart}){
  const {saved,world}=useCurriculum();
  const row=storyPlan(saved,world).rows[chapter.number-1];
  const step=row.steps.find(s=>s.key===stage);
  const {next}=row;
  const complete=step.done&&!step.retry;
  const follow=complete&&next&&!next.locked;
  const start=!complete&&stage==='battle'&&onStart;
  const intro=stage==='lab'?row.exercise.goal:stage==='work'?row.hint:
    stage==='battle'?row.region.tool:'先想清每个数字是哪一批、哪一刻的，再动笔。';
  const label=follow?next.label+' · '+next.title:row.complete?'回师门 · 听师父点评':'回到本章';
  const message=help?'别急，先看刚才的反馈。改完再试，已经拿到的奖励会保留。':
    !complete?intro:row.complete?'五步已经走完。把这次学到的办法带回工坊吧。':
    stage==='lab'?'你已经亲手验证过了。换个地方，看看还能不能用上刚才的办法。':
    stage==='battle'?'拿到'+row.region.reward+'了！回信时可以佩戴它，看看它能帮你查出什么。':
    stage==='trial'?'道印收好了。'+row.hint:'这次交付已经记下。把本章余下的事做完，我们再出发。';
  return <aside className="sn-advice" data-mentor={row.id} data-goal={stage} data-action={!!(start||complete)&&!help}>
    <div><b>砚舟师父 · 第{numerals[row.number]}章</b><span>{message}</span></div>
    <div className="sn-links">
      <Link to={'/tutor/?realm='+row.id}>问师父</Link>
      {(follow||start)&&!help&&<Link to={row.chapter}>回看本章</Link>}
      {start?<button className="sn-follow" type="button" onClick={onStart}>迎战{row.region.spirit}<Icon name="arrow" size={15}/></button>:
      <Link className="sn-follow" to={follow&&!help?next.path:row.chapter}>
        {help?'回师父身边补课':label}<Icon name="arrow" size={15}/>
      </Link>}
    </div>
  </aside>;
}

export function StoryBand({saved,world,compact=false}){
  const plan=storyPlan(saved,world);
  const {next}=plan;
  return <Link className={'sn-band'+(compact?' sn-compact':'')} to={plan.path}>
    <span className="sn-letter" aria-hidden="true"><svg viewBox="0 0 44 40" width="43" height="39">
      <path d="M3 15 21 2l19 11 1 21L5 36Z" fill="#ead9b4" stroke="#8e693b"/>
      <path d="m8 22 1-18 26 1-1 19" fill="#fff8e1" stroke="#a8834e"/>
      <path d="M14 9H30M14 13H27M14 17H23" stroke="#697e70" strokeWidth="1.6"/>
      <path d="m3 15 19 10 18-12 1 21-36 2Z" fill="#e9d3a6" stroke="#926935"/>
      <path d="M5 36 22 22l19 12Z" fill="#f3e1bb" stroke="#9a7848"/>
      <circle cx="22" cy="23" r="5.5" fill="#ac4029"/><circle cx="22" cy="23" r="3.5" fill="none" stroke="#fff3c8"/>
    </svg></span>
    <span><b>师徒同行 · 八境来信</b><small>{next?plan.progress?
      '第'+numerals[next.number]+'章 · '+next.region.place+' · '+next.next.title:
      '第一次学？跟砚舟师父从问津渡划出第一桨。':'八章已结 · 已获工坊钥匙'}</small></span>
    <strong>{next?plan.progress?'续读 '+plan.done+'/8':'拜师启程':'出师'}<Icon name="arrow" size={17}/></strong>
  </Link>;
}
