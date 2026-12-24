import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {useLearning} from '../academy/useLearning';
import {useToday} from '../academy/useToday';
import {projectProgress} from '../academy/verlProject/route';
import {labCatalog} from '../academy/labCatalog';
import {reviewDate} from '../academy/studyClock';
import {Icon} from '../academy/common';
import Mentor from '../academy/story/Mentor';
import {labLink,levels,recommendLab} from '../academy/coach/model';
import '../academy/coach/Shelf.css';

const shelves=[
  ['一','小船入门','从一次选择到一组答卷','j1 j2 j3 j4 crossing j5 j6'],
  ['二','系统实战','跟踪一份补丁怎样被训练系统使用','s1 s2 s3 s4 s5 s6'],
  ['三','工程进阶','用显存和带宽算一笔账','memory hardware parallel inference'],
];
function Entry({lab,saved,day,current}){
  const {id,title}=lab;
  const done=saved.labs[id];
  const record=saved.recaps[id];
  const summary=saved.coaching[id];
  const review=saved.clock.reviews['recaps.'+id];
  const status=!done?'待动手':record?.last===false?'待订正':record?'复盘通过':'待复盘';
  return <li data-exercise-id={id} data-current={current}>
    <Link className="lc-exercise" to={labLink(id)}>
      <span className="lc-seal" data-stamped={!!done} aria-hidden="true">
        <Icon name={done?'check':'experiment'} size={18}/>
      </span>
      <div><strong>{title}</strong>
        <small>{summary?levels[summary.hint]+' · ':''}{status}
          {review&&!review.retry?' · '+reviewDate(review,day):''}</small></div>
      <span>{done?'再练':'跟练'} <Icon name="arrow" size={15}/></span>
    </Link>
    {done&&<div className="lc-again">
      <Link to={labLink(id,'solo')}>独立重练</Link>
      <Link to={labLink(id,'review')}>{record?.last===false?'订正错题':'做复盘题'}</Link>
    </div>}
  </li>;
}

export default function Coach(){
  const saved=useLearning();
  const day=useToday();
  const project=projectProgress(saved);
  const {lab,mode,why}=recommendLab(saved);
  const done=labCatalog.filter(l=>saved.labs[l.id]).length;
  const passed=labCatalog.filter(l=>saved.recaps[l.id]?.last).length;
  return <Layout title="师父带练" description="跟着砚舟做 17 个互动实验。先自己试，卡住再看提示，最后换个例子检查自己是否真的懂了。">
    <main className="arl-wrap lc-shelf">
      <header>
        <h1 className="arl-brush">师父带练</h1>
        <Link to="/progress/#coach">修炼手记 · 动手 {done}/17 · 复盘 {passed}/17 →</Link>
      </header>
      <section className="lc-banner" aria-label="师父的建议">
        <div>
          <b>砚舟师父 · {mode==='review'?'换个场景':mode==='solo'?'放手一试':'这一课'}</b>
          <h2>{lab.title}</h2>
          <p>{why}</p>
          <Link to={labLink(lab.id,mode)}>{mode==='review'?'去复盘':mode==='solo'?'独立再练':'跟师父练'} <Icon name="arrow" size={18}/></Link>
        </div>
        <div aria-hidden="true"><Mentor/></div>
      </section>
      <div className="lc-intro">
        <p>先自己试。卡住时点「给点提示」听思路，再点「指出位置」看该动哪里。想安静练习就选「自己试」。</p>
        <Link to="/tutor/">有问题？问砚舟 →</Link>
      </div>
      <Link className="lc-practicum" to={project.next?project.path+'#workbench':'/projects/verl/#handoff'}>
        <Icon name="cube" size={23}/><span><strong>跟师父做一个 verl 项目</strong>
          <small>读源码、查故障、测性能，亲手恢复一次中断的训练。</small></span>
        <b>{project.next?project.done+'/4 · '+project.next.label:'独立交付'} →</b>
      </Link>
      <div className="lc-shelves">{shelves.map(([index,title,detail,ids])=>
        <section key={index}>
          <h2><span>{index}</span>{title}</h2><p>{detail}</p>
          <ul>{ids.split(' ').map(id=><Entry key={id} saved={saved} day={day}
            lab={labCatalog.find(l=>l.id===id)} current={lab.id===id}/>)}</ul>
        </section>)}
      </div>
      <footer>带练只看这项实验里的选择和数值。{saved.temporary?'当前无法持久保存，刷新后记录可能丢失。':
        '本浏览器只保留最近一次完成时用到的最高提示、实验完成情况和答题记录。'} 看提示不扣分。完成操作记「行」，复盘答对记「知」。</footer>
    </main>
  </Layout>;
}
