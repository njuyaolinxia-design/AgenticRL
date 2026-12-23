import StudyResult from '../academy/StudyResult';
import React, {useState} from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {recordAttempt} from '../academy/learning';
const questions={
  verl:{correct:0,title:'先试一次自动批卷',hint:'标准答案是 7。哪一份能被严格评分规则判为 1 分？',options:[
     ['#### 7','1 分。程序找到了四个井号和空格，取到的数字 7 与标准答案相同。'],
     ['#### 9','0 分。格式正确，但取出的数字 9 与标准答案不同。'],
     ['答案是 7','0 分。你看得出答案是 7，程序却在找「#### 」这个前缀。它没有提取到数字。']
  ]},
  uni:{correct:2,title:'先猜猜，模型考了几分？',hint:'用标准补丁跑了 500 道题，500 道都执行完，492 道被判为通过。模型准确率是多少？',options:[
    ['100%','500 次都执行完了，说明脚本都返回了结果。执行完成和答案通过是两件事。再想想这次是谁写的答案。'],
    ['98.4%','492 ÷ 500 的确是 98.4%。这是标准补丁的通过率。再看一眼，模型有没有参加这场考试？'],
    ['无法判断','答对了。这里输入的是事先准备好的标准补丁，模型还没开始答题。接下来该查的是另外 8 份补丁为什么没通过。']
  ]}
};
export default function TryIt({kind}){
  useBrokenLinks().collectAnchor('try');
  const {title,hint,options,correct}=questions[kind]; const [choice,setChoice]=useState(null);
  const [passed,pass]=useState(false);
  function choose(i){
    // After the correct choice, explore the other explanations freely.
    if(i===choice)return;
    if(!passed)recordAttempt('quiz',kind,i===correct);
    if(i===correct)pass(true);
    setChoice(i);
  }
  return <section id="try" className="practice" aria-label={title}>
    <strong>{title}</strong><p>{hint}</p>
    <div>{options.map(([label],i)=><button type="button" key={label} aria-pressed={choice===i} onClick={()=>choose(i)}>{label}</button>)}</div>
    <p role="status">{choice===null?'选一个答案，查看解释。':options[choice][1]}</p>
    {choice!==null&&<StudyResult item={'quizzes.'+kind}/>}
    <small>{passed?'已答对。可继续比较其他选项，不重复计分。':'作答会记入手记，答错可再选。'} <Link to="/progress/">查看修炼手记 →</Link></small>
  </section>
}
