import Companion from './story/Companion';
import {useLocation} from '@docusaurus/router';
import {useCurriculum} from './useCurriculum';
import {mainQuest} from './mainQuest';
import {Icon} from './common';
import StudyResult from './StudyResult';
import React from 'react';
import Link from '@docusaurus/Link';
import {labCatalog} from './labCatalog';
import {useLearning} from './useLearning';
import {useToday} from './useToday';
import './LabMark.css';

function NextPractice({id}){
  const {course,world,saved}=useCurriculum();
  const {search}=useLocation();
  if(course.next||new URLSearchParams(search).has('mentor'))return null;
  // Show a handoff only for a lab on the active path. A detour, coach
  // replay or reset does not complete its prerequisites.
  const before={...saved,labs:{...saved.labs,[id]:false}};
  if(mainQuest({course,world,saved:before}).id!==id)return null;
  const task=mainQuest({course,world,saved});
  return <div className="lab-quest">
    <span>主线下一步 · {task.title}</span>
    <Link to={task.path}>{task.action}<Icon name="arrow" size={16}/></Link>
  </div>;
}

export default function LabMark({id, pending}) {
  const {labs, clock, temporary} = useLearning();
  const day=useToday();
  const today=clock.days.find(row=>row.day===day);
  const practiced=!!today?.items.includes('labs.'+id);
  const {steps} = labCatalog.find(lab => lab.id === id);
  const done = !!labs[id];
  const count = labCatalog.filter(lab => labs[lab.id]).length;
  return <div className="lab-mark" data-lab={id} data-done={done} data-today={practiced}>
    <span aria-live="polite" aria-atomic="true">
      <strong>{practiced ? '实验已完成' : (done?'重练 · ':'')+(steps.length === 1 ? '动手目标' : '已做 ' + (steps.length - pending.length) + ' / ' + steps.length + ' 步')}</strong>
      {practiced ? temporary ? '刷新后可能丢失，请允许本地存储。' : '今日动手任务已达成。' : pending.length ? steps[pending[0]] + '。' : '操作已完成。'}
    </span>
    {practiced&&<StudyResult/>}
    <Companion stage="lab" activity={id}/>
    {done&&!id.startsWith('j')&&id!=='crossing'&&<NextPractice id={id}/>}
    {!id.startsWith('j')&&<Link to="/progress/">修炼手记 · 实验 {count}/{labCatalog.length} →</Link>}
  </div>;
}
