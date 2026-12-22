import React,{useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import {Intro,Icon} from '../academy/common';
import {Options} from '../academy/StudyTools';

const sjtu=['课程表与讲义','https://wnzhang.net/teaching/sjtu-rl-2024/'];
const post=['全课目录','https://rlhfbook.com/course'];
const books=[
  ['起步','中文视频','眼前看到的东西，够做决定吗？','赵世钰 · 强化学习的数学原理 · 第 1 课','https://www.bilibili.com/video/BV1sd4y167NS/?p=2',
    '先看状态、动作和策略。想象两艘船看见同一块礁石，一艘顺流、一艘逆流。你还想让观察里多出哪一项？','/journey/1/','拆开一条航行记录',['作者教材与视频目录','https://github.com/MathFoundationRL/Book-Mathematical-Foundation-of-Reinforcement-Learning']],
  ['起步','中文视频','总选目前分数最高的，哪里会吃亏？','上海交大 · 张伟楠 · 第 1 讲 探索与利用','https://www.bilibili.com/video/BV1jUHdePEUZ',
    '先看多臂老虎机。每拉一个手柄，只知道所选手柄的收益。再想想小船的远路多了哪一步，为什么还要考虑未来。','/crossing/','关掉探索看六趟',sjtu],
  ['起步','中文教材','为什么一条轨迹不能随便拆？','动手学强化学习 · 马尔可夫决策过程','https://hrl.boyuai.com/chapter/1/马尔可夫决策过程',
    '对照状态转移和回报的定义。把两艘船的记录交错排好，找一次不能把下一行直接当作下一步的地方。','/journey/2/','给两艘船分账'],
  ['起步','中文视频','为什么收到 1 分，估值只涨到 0.5？','上海交大 · 张伟楠 · 第 3 讲 值函数估计','https://www.bilibili.com/video/BV13yHfeeEo2',
    '找时序差分（TD）部分。圈出旧值、目标和更新的比例，再用相同的比例算第二次。','/journey/3/','分开记分与更新',sjtu],
  ['起步','中文教材','桥上的 1 分怎么传给渡口？','动手学强化学习 · 时序差分算法','https://hrl.boyuai.com/chapter/1/时序差分算法',
    '读 Q-learning 的单步更新。手指沿着公式走一遍，写下第二次上桥时能用到的桥上旧估值。','/journey/4/','走两趟看变化'],
  ['起步','英文代码课','换一张冰湖地图，选路表还能用吗？','Hugging Face · Deep RL Course · Unit 2 实操','https://huggingface.co/learn/deep-rl-course/en/unit2/hands-on',
    '先做 FrozenLake 部分。找出 Q 表的行和列各代表什么，对照训练时的探索和测试时的选路。想先在本机跑通，可用本站的三格小表。','/crossing/','运行纯 Python 小实验'],
  ['训练','中文视频','从选路表到大模型，中间换了什么？','上海交大 · 张伟楠 · 第 8 讲 策略方法','https://www.bilibili.com/video/BV199pzeUEMA',
    '重点看策略梯度。用一句话描述“提高一个动作的概率”和“更新一个动作的估值”各自在改什么。','/systems/2/','看四份答案怎样影响训练',sjtu],
  ['训练','中文视频','模型怎么从多次尝试里学推理？','台大 · 李宏毅 · 2025 第 7 讲 推理模型','https://www.youtube.com/watch?v=bJFtcwLSNxI',
    '先找训练时的反馈从哪里来。把一次作答写成“题目、回答、如何打分”三列，再给同一题换一个判卷人，预测训练方向会不会改变。','/systems/2/','让判卷人把对错颠倒',['中文讲义','https://speech.ee.ntu.edu.tw/~hylee/ml/ml2025-course-data/reasoning.pdf']],
  ['训练','英文讲义','代码的测试结果怎样变成奖励？','Stanford CS336 · Lecture 16 · RLVR','https://github.com/stanford-cs336/lectures/blob/main/lecture_16.pdf',
    '对照可验证奖励的讲解。把测试通过、测试失败、测试服务没有返回分成三栏，想想哪两栏有证据判断代码。','/journey/5/','拿走一份分数',['2026 课程表与作业','https://cs336.stanford.edu/']],
  ['训练','英文视频','同样的样本，为什么长回答可能影响更大？','Nathan Lambert · Post-Training · Lecture 4','https://www.youtube.com/watch?v=i-AIMpZHgeg',
    '找损失聚合（loss aggregation）。如果两个答案各有 2 和 8 个参与训练的词元，按词元平均时后者占 8/10，先各自平均再按答案平均时只占一半。','/systems/1/','标出该由模型负责的词元',post],
  ['训练','英文文档','每份答案减掉平均分，训练就完成了吗？','Hugging Face TRL · GRPO Trainer','https://huggingface.co/docs/trl/main/en/grpo_trainer',
    '先看优势的计算，再看损失。找出组内比较、缩放与更新各发生在哪里。对照第五关只算到哪一步。','/systems/2/','手算一次组内比较'],
  ['系统','英文视频','一条长回答能让多少卡空等？','Nathan Lambert · From Classical RL to Frontier LLMs','https://www.youtube.com/watch?v=viFNbE11cK8',
    '先看讲义里同步与异步的时间图，指出在等谁。再看队列里旧数据怎样产生。把训练速度固定，预测采样翻倍后真正用于更新的数量。','/systems/3/','调速并检查版本差',['配套系统讲义','https://rlhfbook.com/teach/rl-systems-2026/']],
  ['系统','中文视频','同一批数据，谁负责组织各组 GPU？','童雨轩 · verl 源码解读与 HybridFlow 编程范式讲解','https://www.bilibili.com/video/BV1Cs7WzNEDX',
    '先看控制器怎样安排任务，再找实际执行计算的工作进程。对照论文中的生成和训练阶段，在日志中找各自耗时。源码以对应版本为准。','/docs/frameworks/verl/intro/','读一次真实训练计时',['HybridFlow 论文','https://arxiv.org/abs/2409.19256']],
  ['系统','英文论文','让生成和训练同时跑，要付出什么代价？','AReaL · 异步强化学习系统','https://arxiv.org/abs/2505.24298',
    '从架构图出发，沿着一条样本画出生成、入队与训练的顺序。分别给生成时和训练时写一个版本号，再查论文如何限制落后程度。','/systems/3/','限制队列最多落后一版',['早期分布式设计 IMPALA','https://arxiv.org/abs/1802.01561']],
  ['系统','英文文档','训练端已经更新，推理端就一定在用新版吗？','vLLM · Weight Updates','https://docs.vllm.ai/en/latest/training/weight_updates/',
    '找权重更新接口的调用顺序。分别写出权重从哪里发、在哪里接收，以及还需要什么证据才能确认某个请求的版本。','/systems/5/','核对两份生成记录'],
  ['可靠性','中文视频','分数变高，会不会只是记住了题？','台大 · 李宏毅 · 2025 第 9 讲 如何评量大型语言模型的推理能力','https://www.youtube.com/watch?v=s266BzGNKKc',
    '先看讲义前几页关于记忆和推理的讨论。保留算术结构，把题目里的数字、名字和表达方式都换一轮。列出你会固定的评测条件。','/journey/6/','检查两次评估能否比较',['中文讲义','https://speech.ee.ntu.edu.tw/~hylee/ml/ml2025-course-data/reason_eval.pdf']],
  ['可靠性','英文文档','时间到了就等于任务失败吗？','Gymnasium · Handling Time Limits','https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/',
    '区分任务本身规定的结束条件与外部截断。再换到判题服务，讨论缺少分数时能不能自己补零。这两种场景要分别定义处理规则。','/journey/2/','看看被切断的航程'],
  ['可靠性','英文文档','手里有模型文件，掉线后就能接着训练吗？','verl · Using Checkpoints to Support Fault Tolerance Training','https://verl.readthedocs.io/en/latest/advance/checkpoint.html',
    '看 save_contents 中的 model、optimizer 和 extra。区分模型参数、优化器的历史以及学习率进度。最后再问一次，恢复了这些状态，如何判断一份补丁是否应该重新执行？','/systems/6/','区分恢复训练和重放任务',['PyTorch 检查点教程','https://pytorch.org/tutorials/beginner/saving_loading_models.html']],
  ['可靠性','英文论文','一次成功率升高，能证明模型稳定进步吗？','Agarwal 等 · Deep RL at the Edge of the Statistical Precipice','https://arxiv.org/abs/2108.13264',
    '先读摘要和区间估计图，关注重复实验的波动。第六关先处理另一层问题——哪些结果没有被观察到。要分清缺失造成的上下界和重复抽样的置信区间。','/journey/6/','重算成功率的上下界',['rliable 工具与示例','https://github.com/google-research/rliable']],
];
const filters=['全部','起步','训练','系统','可靠性'];
export default function Library(){
  const [filter,set]=useState('全部');
  const shown=books.filter(row=>filter==='全部'||row[0]===filter);
  return <Layout title="视频与教材" description="中文强化学习视频、代码课、RL Infra 系统讲义、论文和文档。每份资料配一个问题和一项站内练习。">
    <main className="library-page">
      <Intro title="视频与教材" eyebrow="选读 · 强化学习与系统"><span>带着一个问题去看。</span><span>回来做实验，讲给自己听。</span></Intro>
      <div className="arl-wrap system-list">
        <div className="map-start"><strong>第一次来</strong>　先看赵世钰第 1 课，再做<Link to="/journey/1/">掌舵练习</Link>。已经懂策略和奖励，直接选「系统」，对照时间图做队列实验。站内课程可以独立完成。</div>
        <Options values={filters.map(f=>[f,f])} label="按主题筛选资料" value={filter} set={set}/>
        <p role="status" className="arl-note">共 {shown.length} 份选读 · 视频链接前往原平台，部分课程另附讲义或目录。</p>
        {shown.map(([topic,kind,question,label,href,focus,path,practice,more])=><article className="book-entry" key={href}>
          <small>{topic}　·　{kind}</small><h2>{question}</h2>
          <a href={href} target="_blank" rel="noreferrer">{label} ↗</a>
          {more&&<a className="companion" href={more[1]} target="_blank" rel="noreferrer">{more[0]} ↗</a>}
          <p>{focus}</p>
          <Link className="arl-link" to={path}>练一练　{practice}<Icon name="arrow" size={16}/></Link>
        </article>)}
        <p className="arl-note">依据课程目录、公开课件、教材、论文及项目文档编排。提问与练习由本站设计。视频可按主题选看，各框架的接口和默认配置请核对对应版本。</p>
      </div>
    </main>
  </Layout>;
}
