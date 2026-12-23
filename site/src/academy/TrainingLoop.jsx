import React,{useState} from 'react';
import Link from '@docusaurus/Link';
import {Icon,pad} from './common';
import {concept} from './curriculum';
import {systems} from './systems';

// Follow the very same four candidates as Systems 02. Keep a missing
// response distinct from an observed failure all the way to publication.
const rows=systems[1].example.rows;
const stages=[
  ['写补丁','同一道题，为什么要试四次？',5],
  ['跑测试','只测一次能发现问题吗？',18],
  ['核对编号','拿到四条回信就能训练吗？',7],
  ['比分数','每份答案比平均分高多少？',3],
  ['更新模型','分数怎样影响下一次选择？',8],
  ['发布新版','哪些回答算新版的结果？',14],
];

export default function TrainingLoop({visit}){
  const [extra,second]=useState(false);
  const [missing,duplicate]=useState(false);
  const [index,show]=useState(0);
  const scores=rows.map((row,i)=>i===3&&!extra?1:Number(row[2]));
  const mean=scores.reduce((n,x)=>n+x,0)/scores.length;
  const [label,question,id]=stages[index];
  const messages=[
    '第 7 版模型把同一个加法函数改了四次。A 和 B 写了两种加法，C 忘了改，D 直接写死了答案 5。',
    extra?'第二题要求 4 + 2 = 6。D 还是返回 5，终于露馅了。两题都通过才能得 1 分。':'只测 2 + 3，D 恰好也得到 5。试试下方的「再测 4 + 2」，看看谁的分数会变。',
    missing?'收到 A、B、C、C。第二条 C 是重发，D 还没到。要先查回执，不能把第二条 C 算给 D。':'收到 A、B、C、D。编号都不重复，分数也都有来源。试试下方的「把 D 换成重复的 C」。',
    missing?'少了 D 的真实成绩，先等齐这组。即使刚好算出相同的平均分，也无法证明每个人都拿对了分。':
      '均分是 '+mean+'。每份得分减去均分。D 比均分'+(extra?'低 0.5':'高 0.25')+'。这里只算差值，完整训练还会考虑缩放和概率。',
    missing?'按本例的整组训练规则，这一组还不能更新模型。恢复 D 的回信再试。':
      (extra?'D 的差值变成负数。':'只用一道测试，写死答案的 D 也得到正向信号。')+'训练会结合这些信号和模型写下每个字的概率来调整参数。差值不能直接加到概率上。',
    missing?'这一组还没产生新版本。先找回 D 的回信，才能继续。':
      '假设更新已经完成。等两台机器都确认装好第 8 版，再接收新请求。旧的四份记录仍标第 7 版，换一道题重新采样才能检验效果。',
  ];
  const values=scores.map((score,i)=>{
    if(index===0)return ['a + b','b + a','a − b','5'][i];
    if(i===3&&missing)return '缺回信';
    if(index<3)return score+' 分';
    if(missing)return '等齐';
    if(index===3)return (score>mean?'+':'')+(score-mean);
    if(index===4)return score>mean?'正向':'负向';
    return '第 7 版';
  });
  const toggle=(kind)=>{
    if(kind==='test'){second(!extra);if(index<1)show(1);}
    else{duplicate(!missing);if(index<2)show(2);}
  };
  return <section id="loop" className="arl-wrap sm-loop">
    <h2>一轮训练怎么运转？</h2>
    <p>跟着系统实战的四份补丁走一圈。点击任一步，改动测试条件，观察后面的结果。这个演示不计分。</p>
    <nav aria-label="训练环节">{stages.map(([title],i)=>
      <button key={title} aria-pressed={index===i} onClick={()=>show(i)}>{pad(i+1)} {title}</button>)}</nav>
    <div className="sm-sample">
      <div aria-live="polite"><h3>{question}</h3><p>{messages[index]}</p>
        <div className="sm-between">
          <a href={'#m'+id} onClick={()=>visit(id)}>{concept(id).title} →</a>
          <button className="arl-link" onClick={()=>show((index+1)%stages.length)}>
            {index===5?'回到采样':'接着看 · '+stages[index+1][0]}<Icon name={index===5?'refresh':'arrow'} size={16}/>
          </button>
        </div>
      </div>
      <div>
        <div className="sm-data" aria-label={label+'的结果'}>{values.map((value,i)=>
          <div key={i}><small>补丁 {'ABCD'[i]}</small><b>{value}</b></div>)}</div>
        <label><input type="checkbox" checked={extra} onChange={()=>toggle('test')}/>再测 4 + 2</label>
        <label><input type="checkbox" checked={missing} onChange={()=>toggle('reply')}/>把 D 换成重复的 C</label>
        <Link to="/systems/2/#case">看四份补丁的原始测试结果 →</Link>
      </div>
    </div>
    <div className="sm-support"><b>整轮都要关注</b>
      <Link to="/systems/4/#lab">显卡够不够？</Link>
      <Link to="/systems/6/#lab">中断后怎么接上？</Link>
      <Link to="/missions/platform/">值得多花这笔钱吗？</Link></div>
  </section>;
}
