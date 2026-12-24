import React from 'react';
import Link from '@docusaurus/Link';
import {useLearning} from '../useLearning';
import {Icon,pad} from '../common';
import {challengeProgress,ticketFor,challengeUrl} from './route';
import './ChallengeLink.css';

export default function ChallengeLink({realm}){
  const plan=challengeProgress(useLearning());
  const t=ticketFor(realm);
  const step=t?plan.rows[t.number-1]:plan.next||plan.repeat;
  const text=step&&(plan.started||t)?pad(step.number)+' · '+step.title:
    plan.done===4?'四案已结 · 回看交接记录':'给你训练日志和源码，你能独立找到故障吗？';
  return <Link className="challenge-entry" to={t?t.path:plan.started?plan.path:challengeUrl}>
    <Icon name="search" size={22}/>
    <span><small>工程师独立挑战 · {plan.done}/4 {t&&step.record?' · '+step.status:plan.solo?' · 独立 '+plan.solo+' 案':''}</small><b>{text}</b></span>
    <Icon name="arrow" size={18}/>
  </Link>;
}
