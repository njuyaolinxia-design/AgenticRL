import React from 'react';
import Link from '@docusaurus/Link';
import {Icon} from '../common';
import {boatPlan} from './route';
import './VolumeLink.css';

export default function VolumeLink({saved,journal=false}){
  const plan=boatPlan(saved);
  const started=plan.rows.some(r=>r.record);
  return <section className={'voyage-link'+(journal?'':' arl-wrap')} id={journal?'boat':undefined}>
    <div>
      <small>第一卷 · 山河问道　/　RL Infra</small>
      <h2>{journal?'小船训练手记':'用一艘小船，搭一套训练系统'}</h2>
      <p>{started||journal?
        '随船实验 '+plan.done+' / 8　·　独立验收'+(plan.exam?'已通过':'待完成'):
        '跟着八境从选路、打分练到排障和提速。手机就能开始。'}</p>
      {journal&&<p>电脑复现{plan.cpu?'已核对':'待验证'}　·　补代码{plan.code?'已核对':'待验证'}</p>}
    </div>
    <div>
      <Link className="arl-link" to={started?plan.path:'/?realm=ferry&step=read#room'}>{!started?'从问津渡试航':plan.complete?(plan.code?'进阶 · 接手 verl':'去电脑实操'):(plan.next.record?'复练':'继续')+' · '+plan.next.title} <Icon name="arrow" size={18}/></Link>
      {journal&&<Link to="/progress/?view=voyages#jr-detail-title">查看九项记录与订正</Link>}
    </div>
  </section>;
}
