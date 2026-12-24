import React,{useState} from 'react';
import {useCoaching} from './coach/useCoaching';
import {systemsGuide} from './coach/systems';
import {binaryPolicy} from './simulate';
import {Options,slider} from './StudyTools';

const rules=[
  [1,0,'按对错打分','更新后，正确率和评分器给出的平均分一起提高。'],
  [1,1,'全给满分','判卷人分不清两个选项。选哪一个都拿满分，程序没有理由改变倾向。'],
  [0,1,'对错颠倒','训练提高了判卷人喜欢的答案的概率，可这正好是错的那个。'],
];
const percent=p=>(p*100).toFixed(1)+'%';
export default function PolicyLab(){
  const [updates,setN]=useState(1);
  const [choice,set]=useState(0);
  const [correct,wrong,,why]=rules[choice];
  const {p,expected}=binaryPolicy({updates,correct,wrong});
  const {coach,mark}=useCoaching('s2',[choice===0 && updates===10, choice===2 && updates===10],
    {choice,updates,p,expected},systemsGuide);
  return <section className="lab-block learn-block">
    <div className="learn-heading"><h2>实验 · 判卷人把对错颠倒了</h2>
      <button className="arl-link" onClick={()=>{set(0);setN(1);}}>重置实验</button></div>
    {coach}
    <p>把问题缩小到只需选一次。算式 6 + 1，程序只能回答 7 或 9，开始时各有一半机会。这里的策略就是这两个概率。训练想提高的是判卷人给出的平均分。</p>
    <p>先按对错打分，把更新次数调到 10。记住平均分，再把判卷人换成「对错颠倒」。平均分相同，答对的机会也相同吗？</p>
    <Options label="打分规则" value={choice} set={set} values={rules.map((r,i)=>[i,r[2]])}/>
    {slider('从初始策略开始更新',updates,setN,0,20,' 次')}
    <div className="queue-result" role="status">
      <p>答 7 得 {correct} 分，答 9 得 {wrong} 分。按当前策略反复答题，预期平均得 <b>{expected.toFixed(3)}</b> 分。</p>
      <div className="queue-stack" aria-hidden="true"><i style={{width:percent(p)}}/><i style={{width:percent(1-p)}}/></div>
      <div className="queue-key"><span>答 7（对）{percent(p)}</span><span>答 9（错）{percent(1-p)}</span></div>
      {updates?why:'还没更新。换判卷人，能改变平均分，却改变不了初始的五五开。'}
    </div>
    {mark}
    <details className="code-lab">
      <summary>多走一步 · 头一次更新，为什么是 56.2%？</summary>
      <p>先选「按对错打分」。用一个数 z 表示偏好，越大越偏向 7。用函数 p = 1 ÷ (1 + exp(−z)) 把它变成概率。exp 是指数函数，z 为 0 时，p 正好是 0.5。</p>
      <p>预期平均分 = p × 答 7 的分数 + (1 − p) × 答 9 的分数。把 z 调高一点，平均分会变多少？这个变化率叫梯度，这里等于 p × (1 − p) × 两个分数之差。我们按梯度的方向更新，步长取 1。</p>
      <p>第一次把 z 从 0 增加到 0 + 0.5 × 0.5 × (1 − 0) = 0.25。代回去得 p ≈ 0.562。若两项都得 1 分，分差为 0，偏好就停在原地。</p>
    </details>
    <div className="arl-note">为单独观察更新方向，这里假设两项奖励都已知，直接算期望得分的梯度。大模型通常只能看到部分采样结果，再用它们估计更新方向。这个小例子省略了长序列和 GRPO 等算法的具体损失。选读 <a href="https://spinningup.openai.com/en/latest/spinningup/rl_intro3.html">Spinning Up · 策略优化</a>。</div>
  </section>;
}
