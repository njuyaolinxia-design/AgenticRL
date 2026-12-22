import React from 'react';
import CodeBlock from '@theme/CodeBlock';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Pause} from './StudyTools';
import {pad,Icon} from './common';
import source1 from '../../static/labs/system01.py';
import source2 from '../../static/labs/system02.py';
import source3 from '../../static/labs/system03.py';
import source4 from '../../static/labs/system04.py';
import source5 from '../../static/labs/system05.py';
import source6 from '../../static/labs/system06.py';
import './SystemCode.css';

const pinned = 'https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/';
const labs = [
  {
    source: source1,
    title: '让工具结果回到正确的一次调用',
    task: '下面用数字代替词元。模型写 3 个，工具返回 4 个，模型再写 2 个。运行前先猜，保留全部上下文后，究竟有几个位置直接参与策略学习？',
    read: '看 pending 和 response_mask。前者记下还没等到结果的请求编号，后者为每个词元留一位标记。extend 把一串元素追加到已有列表末尾。',
    explain: '9 个位置里有连续的 4 个零，正好对应工具返回的内容。程序既保留了报错，又能只挑出模型的 5 个动作位置。这里只演示交互记录的整理，没有调用真实分词器。',
    challenge: {question: '只把第二行事件中的 A-1 改为 B-1。长度没变，程序还会通过吗？', answer: '会报“无法配对的工具结果 B-1”。即便两个数组长度一致，也可能把别人的测试结果拼到 A 的记录里。这里每个请求编号只用一次，真实并发系统还要用尝试编号等字段区分不同会话。'},
    upstream: 'verl/experimental/agent_loop/agent_loop.py#L88-L98',
    anchor: 'AgentLoopOutput',
    inspect: '对照 response_ids 和 response_mask 的字段定义，找出工具输出在两个列表中各占什么位置。',
  },
  {
    source: source2,
    title: '从四行记录算到逐词元优势',
    task: '把 A 到 D 放进同一批次。先查身份，再算每份答案的相对好坏，最后用掩码跳过工具返回的位置。观察 A 和 B 的优势大小和出现次数。',
    read: 'keys 排序后逐项比对，能识别重复与缺失。stdev 使用样本标准差。1e-6 表示百万分之一。为方便手算，脚本只接受这一题的四份二值奖励，最后一行展示时才保留三位小数。',
    explain: '同一份测试结果先产生一个标量，再按模型动作位置展开。A 的 +0.866 重复 5 次，B 的重复 3 次。这里复算固定版本中 GRPO 的结果优势，不包含概率比、裁剪、损失聚合或反向传播。完整性检查是本练习加在算法之前的约束。',
    challenge: {question: '只把最后一行尝试编号 D 改成 C，再试把四个奖励都设为 1。两次运行有什么不同？', answer: '第一次在组批前报错。恢复 D 后再把四个奖励改为 1，程序能运行，但样本标准差和所有优势都为 0。前者是数据重复，后者是组内没有相对差异。两者应分别统计。'},
    upstream: 'verl/trainer/ppo/core_algos.py#L300-L363',
    anchor: 'compute_grpo_outcome_advantage',
    inspect: '从第 336 行的逐回答求和读到第 361 行的掩码。上游以 index 分组，默认启用标准差缩放。本例直接给出求和后的分数。',
  },
  {
    source: source3,
    title: '一条回答用了两版模型，该算落后几版？',
    task: '把场景切回四份补丁。C 先用 v5 写了测试请求，等工具返回时模型已更新，后半段用 v7 续写。训练端也在用 v7。如果只记录最后一个版本，会漏掉多大的差距？',
    read: '这里对照的训练器在第 8 步更新前用 8 − 1 作为版本基准。用这个基准分别减去最新和最旧的生成版本，得到两端的差距。本例按最旧一段把关，有一份超限就先搁置整组。',
    explain: 'C 的最小版本差为 0，最大为 2。跨度 3 表示 v5 至 v7 的区间宽度，无法据此断定它用过 v6。整组暂缓是练习设定，实际系统要结合续写协议和算法对旧数据的容忍度决定。',
    challenge: {question: '把 limit 从 1 改成 2。样本变新了吗？', answer: '超限列表变空，四份都可送去训练。C 的最大版本差仍是 2。放宽阈值只改变接纳规则，没有重新采样，也不能说明旧策略和新策略的概率已经接近。'},
    upstream: 'verl/trainer/ppo/v1/trainer_base.py#L2023-L2048',
    anchor: 'trajectory_staleness_worst',
    inspect: '看第 2035 至 2037 行三条计算式。不同训练器可能从不同步号开始记，移植时先核对基准。',
  },
  {
    source: source4,
    title: '从 verl 原始日志估算加速空间',
    task: '下面换成 verl 官方 GSM8K 教程公开的两步 PPO 示例日志，保留原步号与全部六个 timing 字段，单位为秒。这些计时来自上游，未在本站复跑 GPU 训练。先找出哪一项最慢，再试算只把生成时间减半的收益。',
    read: 'gen 是生成，ref 是参考模型计算，values 是估计价值，adv 是计算优势，update_critic 与 update_actor 分别更新价值模型和作答模型。脚本按字段名取数，假设六项串行且其余五项不变，算出小计 ÷（小计 − 生成时间的一半）。',
    explain: '第 0 步里，生成一项用 21.470 秒，但两项更新合起来用 35.978 秒。生成提速一倍，六项小计仍需 56.982 秒。这里算的是串行假设下的速度比。若时间段重叠，或日志没记录队列和通信，就要按实际时间线重新测整步。两条日志也不能代表所有 RL 工作负载。',
    challenge: {question: '把 gen / 2 改为 gen，等价于把生成时间全部省掉。第 0 步的速度上限是多少？', answer: '67.717 ÷ (67.717 − 21.470) ≈ 1.46 倍。这个上限仅针对六项串行小计。真正加卡前，先量一批稳定步骤的墙钟时间，再核对每秒有效词元、每小时成本和任务质量。'},
    upstream: 'docs/start/quickstart.rst#L129-L136',
    anchor: 'Quickstart · 第 133、134 行',
    inspect: '对照这两行的六个 timing 字段。verl 入门页用其中三项练手，两种小计的分母不同，估算值也不同。',
  },
  {
    source: source5,
    title: '找出请求成功背后的旧权重',
    task: '假设四个请求都正常返回。按同一套规则查一遍，副本是否已经就绪，以及它实际用的是不是 v8。每个请求只生成一段。',
    read: 'ready_at 是副本宣告 v8 可用的时刻。starts 记下真正开始执行的时刻和实际权重版本。按顺序检查，可以为每条异常找出第一个可操作的原因。',
    explain: 'r2 在乙就绪前就开工，先查路由。r3 在就绪后仍用 v7，先核对加载回执和实例身份。r4 没有证据，应先补记录。这段代码用构造的日志演示审计，未传输模型权重。',
    challenge: {question: '把乙的就绪时间从第 5 秒提前到第 2 秒。r2 会通过吗？', answer: '它会从“路由过早”变成“就绪后仍用错版本”。改一条控制端记录不能改变执行端已经用过的权重。真实审计需要可信的执行端记录，并核对时钟是否可以比较。'},
    upstream: 'verl/checkpoint_engine/base.py#L840-L878',
    anchor: 'WeightUpdateTicket',
    inspect: '找 trainer_published 与 rollout_committed，再看何时记录已应用的步号。示例中的逐请求核查还需要额外埋点。',
  },
  {
    source: source6,
    title: '关掉数据库，再收一次重复回执',
    task: '把完成结果写进本机 SQLite 文件。A 得 1，C 得 0。提交事务并关闭连接，再重新打开。假设 A 的成功回执丢过一次，现在又送来一份，完成数会变成 3 吗？',
    read: 'PRIMARY KEY 让同一编号只能占一行。commit 提交本次写入。重复编号到达时先保留旧记录，再比较两次分数。实验仅操作独立临时目录，结束后自动清理。',
    explain: '两次 A 算一份，得零分的 C 也算一份。待核查的 B 和 D 需要分别看原补丁和写入回执。关闭后重连验证了本地已提交记录可复用，尚未验证节点失效或外部工具执行的原子性。',
    challenge: {question: '把重发那一行的 key, score 改为 "A", 0。为什么不直接覆盖？', answer: '程序报“同一尝试出现矛盾分数”。可能是测试版本变了，也可能是编号冲突。真实系统要连同任务、模型、环境和补丁身份一起核对。只在数据库内去重，不能阻止外部文件被重复写入。'},
    upstream: 'verl/trainer/ppo/v1/streaming_dataloader.py#L1217-L1256',
    anchor: 'completed_by_uid',
    inspect: '找出按会话编号去重、计算缺额和发起补发的三处代码。上游使用队列元数据，本例用本地表演示同一条计数规则。',
  },
];

export default function SystemCode({id}){
  const task = labs[id-1];
  const filename = 'system'+pad(id)+'.py';
  const download = useBaseUrl('/labs/'+filename);
  // Webpack imports the same file as the download. Keep both blocks visible in static HTML.
  const [python, transcript] = task.source.trim().split(/\r?\n# 运行输出\r?\n/);
  const output = transcript.replace(/^# /gm, '');
  return <section className="system-code study-copy" id="code" aria-labelledby="code-title">
    <div className="arl-kicker">工程练习 · Python</div>
    <h2 id="code-title">{task.title}</h2>
    <p>{task.task}</p>
    <div className="system-code-source">
      <a href={pinned+task.upstream} target="_blank" rel="noreferrer">verl · {task.anchor} ↗</a>
      <small>源码版本 c147f56</small>
      <p>{task.inspect}</p>
    </div>
    <p><strong>带着问题读代码　</strong>{task.read}</p>
    <CodeBlock language="python" title={filename}>{python.trimEnd()}</CodeBlock>
    <h3>动手复现</h3>
    <p>只用 Python 3.10 或以上版本的标准库。<a href={download} download={filename}>下载 {filename} <Icon name="arrow" size={15}/></a>，在文件所在目录打开终端，运行下面一行。Windows 可把 python3 换成 py。</p>
    <CodeBlock language="bash">{'python3 '+filename}</CodeBlock>
    {id===4&&<details className="code-lab">
      <summary>可选核对 · 直接读上游原文件</summary>
      <p>下载<a href="https://raw.githubusercontent.com/verl-project/verl/c147f560992eda47e4b599f20d536b63c51d23a4/docs/start/quickstart.rst" target="_blank" rel="noreferrer">固定版本的 quickstart.rst</a>，保持原文件名，放在脚本旁边。以下命令直接解析原文件第 133、134 行，输出应和内置摘录相同。其他版本的行号与字段可能不同。</p>
      <CodeBlock language="bash">{'python3 system04.py quickstart.rst'}</CodeBlock>
    </details>}
    <CodeBlock language="text" title="本地运行输出">{output}</CodeBlock>
    <p>{task.explain}</p>
    <Pause item={task.challenge} kind="改一处"/>
  </section>;
}
