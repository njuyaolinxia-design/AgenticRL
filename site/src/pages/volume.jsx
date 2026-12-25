import React,{useEffect,useRef} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {useLocation,useHistory} from '@docusaurus/router';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {Icon,pad} from '../academy/common';
import {useCurriculum} from '../academy/useCurriculum';
import {projectProgress} from '../academy/verlProject/route';
import {engineerProgress} from '../academy/engineer/route';
import {challengeProgress} from '../academy/challenge/route';
import {byId} from '../academy/world/regions';
import {boatPlan,boatPath} from '../academy/volume/route';
import Exercises from '../academy/volume/Exercises';
import Workshop from '../academy/volume/Workshop';
import '../academy/volume/Volume.css';

function Handoff({saved}){
  const p=projectProgress(saved),e=engineerProgress(saved),c=challengeProgress(saved);
  const levels=[
    [p.path,'读懂真实训练代码','跟着一次加法请求，标出采样、工具调用、判分和更新的位置。交出带源码依据的故障分析。',p.done+' / '+p.rows.length+' 阶段'],
    [e.path,'设计一套可运行的系统','先做显存预算，再选并行和采样方式。写清机器数、版本限制、监控指标和故障恢复顺序。',e.done+' / '+e.rows.length+' 站'],
    [c.path,'独立处理故障工单','关掉提示，用日志定位原因，设计只改一个条件的实验，说明修复、验证和回退步骤。',c.solo+' / '+c.rows.length+' 独立通过'],
    ['/docs/advanced/capstone/','在多卡环境复验','接入工具，跑一次短训练。保留配置和时间线，报告等量、等质下的吞吐变化，并演练中断恢复。','需要 GPU · 自行验收'],
  ];
  return <section id="handoff" className="vo-handoff">
    <div className="arl-kicker">迁移到真实框架　/　verl</div>
    <h2>把小船换成会写代码的助手</h2>
    <p>观察变成任务描述，选路变成生成补丁，过关分数来自测试结果。小船只学两个数字，真实模型的参数要分放在多张显卡上。带上你的实验记录，逐步接手这套系统。</p>
    {levels.map(([path,title,goal,stat],i)=><Link key={path} to={path}>
      <strong>{pad(i+1)}</strong>
      <span><b>{title}</b><small>{goal}</small></span>
      <em>{stat} <Icon name="arrow" size={16}/></em>
    </Link>)}
    <details><summary>怎样证明我可以独立交付？</summary>
      <p>找一位没看过你操作的同学，只交给他代码版本、环境、命令、输入和预期指标。请他复跑训练，在指定批次中断，再用你的说明恢复。</p>
      <p>一起核对三件事。有效样本有没有漏用或重复？重启后的参数与质量是否在事先约定的误差内？优化前后的输入、设备、计时范围是否相同？保留原始日志和不达标时回退的命令。</p>
    </details>
  </section>;
}

export default function Volume(){
  const {saved,temporary}=useCurriculum();
  const {search,hash}=useLocation();
  const history=useHistory(),base=useBaseUrl('/');
  const browser=useIsBrowser(),links=useBrokenLinks();
  for(const anchor of ['lesson','workshop','handoff'])links.collectAnchor(anchor);
  const id=new URLSearchParams(browser?search:'').get('realm');
  const plan=boatPlan(saved),lesson=useRef(null);
  const legacy=plan.rows.find(r=>r.id===id&&id!=='audit');
  const audit=id==='audit'||hash==='#lesson';
  useEffect(()=>{
    if(!browser)return;
    if(legacy){
      history.replace(base+boatPath(id).slice(1));
    }else if(audit){
      lesson.current?.focus({preventScroll:true});
      lesson.current?.scrollIntoView({block:'start'});
    }
  },[browser,id,audit,history,base]);
  return <Layout title="小船训练项目 · CPU 实操与独立验收" description="完成八境后，用普通电脑独立搭建一套小船训练系统，排查故障、恢复训练和验证提速。">
    <main className="arl-wrap vo-book">
      <header className="vo-hero">
        <div className="arl-kicker">第一卷 · 项目实战</div>
        <h1>小船训练项目</h1>
        <p>把八境学到的知识接成一套能运行的系统。只需普通电脑和 Python 3.10，手机可以先练故障排查。</p>
        <div><Link className="arl-btn" to="#workshop">开始搭建 <Icon name="arrow" size={16}/></Link>
          <Link to="/volume/?realm=audit#lesson">独立验收</Link><Link to="/">回总图学基础</Link></div>
      </header>
      {temporary&&<p role="status">当前只能临时记录学习进度。</p>}
      <Workshop plan={plan}/>
      <section id="lesson" className="vo-lesson" ref={lesson} tabIndex={-1} aria-label="独立验收">
        <div className="vo-read">
          <div className="arl-kicker">独立验收　/　模拟值班</div>
          <h2>接手一批中断的训练</h2>
          <p>你是今晚唯一的值班工程师。用日志判断从哪一批恢复，再决定是否采用提速方案。</p>
          <p>工单会更换批次、故障和耗时。提交后查看诊断，通过后还能换一份。</p>
          <Link to="/progress/?view=voyages#jr-detail-title">查看实验与验收记录 <Icon name="arrow" size={16}/></Link>
        </div>
        <Exercises id="audit" plan={plan} continueTo={<Link className="arl-btn" to="#handoff">接手真实框架 <Icon name="arrow" size={16}/></Link>}/>
      </section>
      <Handoff saved={saved}/>
    </main>
  </Layout>;
}
