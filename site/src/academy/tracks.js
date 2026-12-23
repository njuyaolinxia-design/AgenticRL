export const tracks=[
  {title:'GPU、分布式训练与推理',task:'给一台机器做容量预算，解释增加并发会先撞到哪条限制。',chapters:[
    ['memory','显存账本 · 训练和推理各要装下什么？','参数 · 梯度 · 优化器状态 · 激活值 · KV Cache · 显存不足（OOM）',[1,10,11,12]],
    ['hardware','一行加法在 GPU 上怎样执行？','Roofline · SM · Warp · HBM · SRAM · Triton · CUDA · BF16 · FP8 · FlashAttention · 算子融合 · 量化',[1,10]],
    ['parallel','一张卡放不下，怎么分到八张？','DP · ZeRO · FSDP · TP · PP · CP · SP · EP · MoE · NCCL 集合通信 · NVLink · InfiniBand · RoCE',[10,11,13]],
    ['inference','同一张卡能同时接多少个请求？','vLLM · SGLang · KV Cache · PagedAttention · RadixAttention · 连续组批 · Chunked Prefill · PD 分离 · 长尾',[5,10,12]],
  ]},
  {title:'RL 训练系统',task:'画一张跨节点时序图，标清权重、样本和工具请求的去向。',chapters:[
    ['hybrid','训练与推理如何共享卡、切换权重？','Hybrid Engine · Colocated · Disaggregated · Sleep · Offload · Refit · Resharding · IPC · CUDA Graph',[11,12,13,14]],
    ['async','吞吐涨了，样本还能用吗？','同步 · One-step Off-policy · Streaming · Partial Rollout · 策略滞后 · 背压',[5,7,8,15]],
    ['sandbox','沙箱和判题服务如何扛住并发？','Docker · Firecracker · gVisor · Kubernetes · 多轮工具 · 环境池 · Reward Model · Verifier · LLM-as-a-Judge',[4,6,16,17,18,21]],
  ]},
  {title:'算法与数值一致性',task:'用同一批词元解释梯度权重，定位两个引擎第一次出现偏差的位置。',chapters:[
    ['objectives','一组奖励怎样进入损失函数？','PPO · GAE · GRPO · DAPO · Dr. GRPO · KL · Clip · 优势归一化',[2,3,6,8]],
    ['mismatch','同一份输出为何有两种概率？','训推一致性 · log_probs · Importance Ratio · 精度偏差 · 对齐',[3,8,14,15,18]],
  ]},
  {title:'性能、恢复与真机验证',task:'交出一次可复查的优化记录，包括环境、基线、时间线、改动、收益和回滚方法。',chapters:[
    ['observability','一轮训练的时间花在了哪里？','Profiling · nsys · Nsight Systems · PyTorch Profiler · Ray Dashboard · MFU · GIL',[9,13,19,21]],
    ['recovery','掉卡后如何恢复到同一步？','异步 Checkpoint · DCP · 弹性扩缩容 · 随机状态 · 去重',[7,9,14,17,20]],
    ['capstone','综合实验 · 用 verl 跟踪一次工具调用','多卡 · Ray WorkerGroup · 资源池 · GRPO · 沙箱 · 基准对照',[5,13,16,17,19,20,22]],
  ]},
];
export const advanced=tracks.flatMap(t=>t.chapters);
export const advancedPath=slug=>'/docs/advanced/'+slug+'/';
export const forModule=n=>advanced.filter(ch=>ch[3].includes(n));
