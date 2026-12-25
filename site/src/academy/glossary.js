// The page and inline tips use the same definitions. Keep ids stable for links.
const boat=['/journey/1/','在问津渡划一桨'];
const log=['/journey/2/','看两艘船的记录'];
const change=['/journey/3/','试一次估值更新'];
const bridge=['/journey/4/','计算两步回报'];
const papers=['/journey/5/','比较四份答卷'];
const patch=['/systems/1/','跟读一次采样'];
const grade=['/systems/2/','核对补丁和分数'];
const queue=['/systems/3/','调节队列速度'];
const clocks=['/systems/4/','读一轮训练计时'];
const publish=['/systems/5/','模拟发布权重'];
const restart=['/systems/6/','模拟中断和重启'];
const budget=['/docs/advanced/memory/','打开显存账本'];
const hardware=['/docs/advanced/hardware/','看 GPU 怎样做加法'];
const cache=['/docs/advanced/inference/','试算 KV 容量'];
const methods=['/docs/advanced/objectives/','对照训练目标'];
const tools=['/docs/advanced/sandbox/','了解沙箱与判题服务'];

function entry(id,label,english,definition,example,[path,lesson],aliases=''){
  return {id,label,english,definition,example,path,lesson,aliases};
}

export const sections=[
  {title:'从划船到做决定',terms:[
    entry('rl','强化学习','RL · Reinforcement Learning',
      '让智能体在尝试中收集反馈，学习怎样做决定，争取获得更高的长期回报。',
      '小船走了几条路线，慢慢学会绕开暗礁。',boat),
    entry('agent','智能体','Agent',
      '根据观察选择动作、与环境交互的行动者。',
      '在改代码的任务里，编程助手会读报错、写补丁、决定何时重跑测试。',patch),
    entry('env','环境','Environment',
      '接收动作、更新情况，再向智能体提供观察和反馈的外部世界。',
      '小船向前划，河道中的水流会改变它实际到达的位置。',boat),
    entry('observation','观察','Observation',
      '智能体此刻能得到的信息，可能只覆盖环境的一部分。',
      '船夫能看到眼前的浮标，却未必知道弯道后有没有暗礁。',boat,'观测'),
    entry('action','动作','Action',
      '智能体在当前这一步选择做的事。',
      '助手决定运行测试，这是动作。测试返回的报错会成为新的观察。',patch),
    entry('reward','奖励','Reward',
      '环境或判题器给出的一次数字反馈，表示按当前规则这次表现如何。',
      '约定靠岸得 1 分、触礁扣 1 分。没有收到判分时，先标成缺失。',boat,'评分 判分'),
    entry('trajectory','轨迹','Trajectory',
      '按时间顺序串起一次尝试中的观察、动作和奖励等信息的记录。',
      '两艘船交替发来记录时，先看哪艘船、第几趟，再按第几桨排列。',log),
    entry('policy','策略','Policy',
      '智能体根据当前可用信息选择动作的规则。规则可以给多个动作分配不同的概率。',
      '同样看到礁石，当前策略可能有八成机会左转、两成机会右转。',change),
    entry('return','回报','Return',
      '从某一步开始，把后续奖励按规则加起来得到的数，可以对较晚的奖励打折。',
      '先得 0 分、下一步得 1 分，折扣因子为 0.9，第一步的回报就是 0.9。',bridge,'累计奖励'),
    entry('discount','折扣因子','Discount factor',
      '计算回报时，奖励每晚一步就多乘一次的系数，常用 γ 表示。',
      '若 γ 为 0.9，晚两步才拿到的 1 分折算到现在是 0.81 分。',bridge,'折扣率 gamma'),
  ]},
  {title:'同一道题，几份答卷',terms:[
    entry('token','词元','Token',
      '模型读入或生成文字时使用的基本单位。怎样切分文字取决于分词器。',
      '同一个英文单词在不同模型里，可能对应一个词元，也可能分成几段。',patch,'分词 标记 tokens'),
    entry('rollout','采样','Rollout',
      '让智能体按某个策略实际尝试，从收到任务一路执行到停止，收集这段经历。',
      '同一题独立试四次，会得到四份轨迹。每次都可能调用多次工具。',patch,'生成 试跑'),
    entry('mean','均值','Mean',
      '把纳入计算的每个数加起来，再除以这些数的个数，也叫平均数。',
      '四份有效分数为 1、1、1、0，均值为 0.75，得 1 分就比均分高 0.25。',papers,'平均分 均分 average'),
    entry('advantage','优势','Advantage',
      '衡量一次选择相对某个参照表现得好多少。不同算法选取和缩放参照的方式会有差别。',
      '只做组内居中时，得分 1 减均分 0.75 得到 +0.25。再按标准差缩放，数值还会变。',grade,'优势值 居中'),
    entry('grpo','GRPO','Group Relative Policy Optimization',
      '一种利用同题多份回答的相对得分来更新策略的方法。组内比较是其中一步。',
      '先试四次，核对四份判分，再看哪些回答表现更好。错把超时记成零会影响整组。',papers,'组相对策略优化'),
    entry('ppo','PPO','Proximal Policy Optimization',
      '一种更新策略的方法。常用的裁剪目标会限制概率变化过大时继续增加的收益。',
      '同一动作在新旧策略下被选中的概率可能变化很大，训练时会比较这两个概率的比值。',methods,'近端策略优化 clip'),
    entry('mask','掩码','Mask',
      '给不同位置打上标记，让计算只纳入需要的部分。',
      '算模型作答损失时，可给它写的词元标 1，给测试工具返回的词元标 0。',patch,'遮罩'),
    entry('verifier','验证器','Verifier',
      '按预先约定的规则检查答案是否合格的程序或服务。',
      '给加法补丁跑两组单元测试。两组都通过才得分，就能排除只会返回固定答案的部分补丁。',grade,'判题器 判卷'),
  ]},
  {title:'一张卡里的显存',terms:[
    entry('gpu','GPU','Graphics Processing Unit',
      '擅长让大量计算同时进行的处理器。模型训练和生成中的矩阵运算常交给它完成。',
      '两列数逐项相加时，许多位置可以同时算。',hardware,'图形处理器 显卡'),
    entry('vram','显存','VRAM · Video memory',
      'GPU 计算时存放数据的空间。模型参数、计算中的中间结果和各种缓存都会占用它。',
      '一张 24 GiB 的卡装下了模型，还得给正在处理的请求留空间。',budget,'视频内存'),
    entry('precision','数值精度','Numerical precision',
      '这里指一个数能表示得多精细。不同存储格式会影响占用空间、数值范围和舍入误差。',
      '单看存储，FP32 每个数用 4 字节，BF16 用 2 字节。其余数据可能仍用另一种格式。',budget,'浮点 BF16 FP16 FP32 FP8'),
    entry('parameter','参数','Parameter',
      '模型内部可以通过训练学到的数。模型权重就是其中一类。',
      '若有 10 亿个参数，每个用 2 字节，单份参数需要 20 亿字节，约 1.86 GiB。',budget,'模型权重 参数量 weights'),
    entry('gradient','梯度','Gradient',
      '描述各个参数小幅变化时，损失会怎样变化的一组数，供优化器计算更新量。',
      '某个参数的梯度为正时，只把它减小一点，在局部通常能让损失下降。',budget,'反向传播'),
    entry('optimizer','优化器状态','Optimizer state',
      '优化器为了计算下一次更新而额外保存的数据，具体存哪些取决于所用算法。',
      'Adam 会为参数跟踪梯度和梯度平方的移动平均值。这两份记录也需要空间。',budget,'Adam 动量'),
    entry('activation','激活值','Activation',
      '模型逐层计算时产生的中间结果。训练时通常要保留其中一部分，以便反向计算梯度。',
      '一次同时处理更多样本，或每份样本更长，常会使这笔开销增加。',budget,'激活 激活重算'),
    entry('kv','KV Cache','Key-Value Cache',
      '逐个生成词元时，缓存先前词元的键和值，下一步计算注意力时可以直接复用。',
      '续写一段长文时，已经读过的部分越多，完整保留历史的 KV 缓存通常越大。',cache,'KV 缓存 键值缓存 键值对'),
    entry('oom','显存不足','OOM · Out of Memory',
      '这里指程序申请一块 GPU 存储空间时分配失败。先弄清报错发生在哪一步。',
      '模型能载入，长回答却生成到一半就报错，可以先检查 KV 缓存和同时运行的请求数。',budget,'爆显存 显存溢出'),
  ]},
  {title:'把训练系统跑起来',terms:[
    entry('training','训练','Training',
      '用数据计算学习信号，再据此调整模型参数的过程。',
      '把判过分的答卷送进训练端，算出梯度并更新参数后，才有了新一版模型。',grade),
    entry('inference','推理','Inference',
      '使用已有模型处理输入并给出输出的过程，通常不更新模型参数。',
      '助手读入题目，逐个生成补丁里的词元，这段生成用到了推理。',cache,'生成 解码'),
    entry('batch','批次','Batch',
      '整理到一起、交给系统做一次批量处理的一批数据。',
      '同一道题的四份尝试组成一组，一个训练批次还可以含有其他题目的组。',grade,'组批 批量 batch size'),
    entry('throughput','吞吐量','Throughput',
      '每单位时间完成的工作量。比较两次结果时，先核对数的是什么、计时从哪开始。',
      '10 秒生成 80 份回答，生成吞吐量是每秒 8 份。若只有 60 份能训练，有效吞吐量是每秒 6 份。',clocks,'吞吐 速度'),
    entry('async','异步','Asynchronous',
      '允许不同环节按各自的节奏工作，先完成的环节可以开始下一项任务。',
      '训练端还在更新参数时，生成端可以继续接单。要记录每份答案实际使用的模型版本。',queue,'异步训练'),
    entry('staleness','策略滞后','Policy staleness',
      '采样时用的策略与训练时的策略已经隔了一段更新。版本差是衡量这种滞后的一种办法。',
      '用第 7 版写的答卷到第 9 版才用，相差 2 版。版本差本身看不出概率变了多少。',publish,'策略陈旧 版本差'),
    entry('sandbox','沙箱','Sandbox',
      '为运行代码或工具划出的受限环境。哪些操作能影响外部系统，取决于具体权限。',
      '重建本地工作区可以清掉临时文件，但已经发到外部服务的请求仍要单独核对。',tools,'隔离 工具调用'),
    entry('checkpoint','检查点','Checkpoint',
      '训练过程中保存的一份状态快照。能从哪一步继续，取决于快照中保存了什么。',
      '只保存模型参数可能足够用来生成回答。恢复训练时，还要检查优化器状态和数据读到的位置。',restart,'断点 恢复 快照 存档'),
  ]},
];

export const glossary=Object.fromEntries(sections.flatMap(section=>section.terms.map(t=>[t.id,t])));

// Search in place or from the standalone dictionary with the same aliases.
export const normalizeTerm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s_·-]/g,'');
const index=Object.fromEntries(Object.values(glossary).map(t=>[t.id,
  [t.label,t.english,t.aliases,t.id,t.definition,t.example].map(normalizeTerm)]));
export const matchesTerm=(term,query)=>index[term.id].some(value=>value.includes(query));
