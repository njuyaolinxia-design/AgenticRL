import React from 'react';
import Link from '@docusaurus/Link';
import {Icon,pad} from '../common';
import {useLearning} from '../useLearning';
import {routeUrl,engineerProgress,stationFor} from './route';
import './EngineerLink.css';

export default function EngineerLink({realm}){
  const plan=engineerProgress(useLearning());
  const station=realm&&stationFor(realm);
  const step=station?plan.rows[station.number-1]:plan.next;
  const label=step&&(realm||plan.started)?pad(step.number)+' '+step.label+' · '+step.title:
    plan.complete?'五站已通过 · 查看工程实践记录':'从一张真实工单到独立设计训练系统';
  return <Link className="eng-entry" to={station?step.path:plan.started?plan.path:routeUrl}>
    <Icon name="compass" size={23}/>
    <span><small>RL Infra 工程师路线 · {plan.done}/5 {step?.record&&' · '+step.status}</small><b>{label}</b></span>
    <Icon name="arrow" size={18}/>
  </Link>;
}
