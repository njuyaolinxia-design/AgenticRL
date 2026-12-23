import StudyResult from '../academy/StudyResult';
import React, {useState} from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {recordAttempt} from '../academy/learning';
const questions={
  verl:{correct:0,title:'先试一次自动批卷',hint:'这道题的标准答案是 7。程序只认四个井号和一个空格后面的数字，数字还要答对才给 1 分。哪份答案能得 1 分？',options:[
     ['#### 7','1 分。程序找到了四个井号和空格，取到的数字 7 与标准答案相同。'],
     ['#### 9','0 分。格式正确，但取出的数字 9 与标准答案不同。'],
     ['答案是 7','0 分。你看得出答案是 7，程序却在找「#### 」这个前缀。它没有提取到数字。']
  ]},
  uni:{correct:2,title:'这是模型的成绩吗？',hint:'测试程序拿出事先准备好的参考答案（标准补丁），检查了 500 道编程题。500 道都执行完，492 道通过。只凭这份记录，模型自己答题的准确率是多少？',options:[
    ['100%','500 次都执行完了，说明每次检查都返回了结果。这里的 100% 是检查完成率。再想想这次是谁写的答案。'],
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
