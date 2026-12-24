import React from 'react';
import Link from '@docusaurus/Link';
import {Icon,pad} from '../common';
import {useLearning} from '../useLearning';
import {stageFor,projectProgress} from './route';
import './ProjectLink.css';

export default function ProjectLink({realm}){
  const saved=useLearning();
  const plan=projectProgress(saved);
  const item=realm?stageFor(realm):plan.next;
  const record=saved.project[item?.id];
  const state=record?.last===false?'待订正':record?.last?'已通过':'';
  return <Link className="pairs-entry" to={item?.path||plan.path}>
    <Icon name="cube" size={22}/>
    <span><small>verl 综合实战 · 师父带练 {plan.done}/4 {state&&' · '+state}</small>
      <b>{item?pad(item.number)+' '+item.label+' · '+item.title:'四步已通过 · 查看实验报告'}</b></span>
    <Icon name="arrow" size={18}/>
  </Link>;
}
