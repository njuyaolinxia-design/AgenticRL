# 从一条轨迹开始学 Agentic RL

[问道 AI Infra · 框架实践](https://njuyaolinxia-design.github.io/ai-infra-wendao/practice/) · [可靠性源码导读](RELIABILITY.md) · [复现命令和验证范围](CHECKS.md) · [源码版本](../labs/frameworks.lock.json)

假设同一道题让模型独立回答四次，服务在两次回答完成后崩溃。重启后还要生成几次？用这个问题串起采样、评分、入队和恢复，就能看清这些项目分别负责什么。

下面按学习顺序整理 11 个项目。每节都能从一份官方材料或一段代码开始，链接固定到调研时的提交。资源说明针对所列示例。**实测**仅指本仓库有记录的检查，其余是读源码或自行尝试的练习，未在本仓库完成端到端训练。

- **只有普通电脑**，先做 01 的本地实验和 11 的文件一致性测试，再读 02、03。
- **想给自己的 Agent 接上反馈**，从 02、04、05 开始，再看 08、09 的环境接口。
- **在维护训练集群**，先看 01、03，再对照 06 的检查点、07 的采样回放和 10 的副本恢复。

## 第一站 · 一条回答什么时候算完成

### 01 · verl ｜ 恢复时，四条回答要重跑几条？

从 [GSM8K 的 PPO 入门示例](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/docs/start/quickstart.rst) 找到 `step:0`，区分生成、优势估计和参数更新。这里的一次采样过程通常叫 rollout。接下来只看采样中断后如何补发。这个小实验与官方的 GPU 训练是两项独立练习。

准备 Git 和 Python 3.10+。已有仓库的读者从项目根目录执行最后两行。

```bash
git clone https://github.com/njuyaolinxia-design/ai-infra-wendao.git
cd ai-infra-wendao
python3 labs/fetch_sources.py
python3 -B labs/compare_verl_recovery.py
```

**先猜再跑。** 第 5 步恢复时，一个处于 `running` 的问题已生成第 0、2 条回答，缺少第 1、3 条。先写下你的预测，再核对输出。

| 加载到的状态 | 实测补发数 | 原因 |
| --- | ---: | --- |
| Uni-Agent 固定的 verl `769b3e6` | 4 | 该版本按整组重发 |
| verl `c147f56`，能读到完成标记 | 2 | 复用原会话 0、2，只补缺少的数量 |
| verl `c147f56`，只有轨迹数据 | 4 | 缺少 `SESSION_FINISHED`，无法确认完成 |

脚本执行两版源码的恢复方法，用内存对象模拟队列和分发器。应看到三项测试通过。**自测**　已保存两条轨迹是否必然节省两次推理？用表中后两行解释。这个结果只说明补发决策，真实落盘和执行端仍需另验。官方 PPO 示例另需至少 24 GB 显存的 GPU。

### 02 · Uni-Agent ｜ 先用标准答案检查评分器

读 [Oracle 验证流程](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/docs/source/quickstart/oracle-verification.md)。用 SWE-Bench 的正确补丁代替模型生成，让沙箱应用补丁，再交给原有评分器。先分清 `solved`、`completed` 和 `error`。

**练习**　有 Ray、数据集和可用沙箱时，把官方小样本命令的 `--limit 8` 改为 `--limit 1`。确认 `total` 为 1，检查是否执行完、是否解题，若失败先查执行错误。示例默认使用 Modal，可能产生费用。普通电脑可以先读官方给出的 500 条汇总，解释为什么 500 条完成、0 条执行出错，仍只有 492 条解题成功。仓库实际验证了部分启动清理和执行错误分类，尚未跑在线 Oracle。

### 03 · TransferQueue ｜ 已经写入的数据，现在就能读吗？

读 [KV 教程第 5 步](https://github.com/Ascend/TransferQueue/blob/b6baf34eec35038564dfee47fdf5bc93827aee78/tutorial/02_kv_interface.py#L157)。同一条回答先写入 `[1, 2]`，再拼接 `[3, 4]`。比较两次 `finalize` 的值，以及 `kv_describe` 和 `kv_exists` 各自回答的问题。

**自测**　指出哪一步能读到完整的 `[1, 2, 3, 4]`。如果客户端等超时，但服务端已经拼接完成，再追加一次会发生什么？运行示例需要 Ray、PyTorch、TensorDict 和 SimpleStorage，可使用 CPU 张量。字段就绪和第 01 节的会话完成标记属于不同层次。

## 第二站 · 从一次请求追到一份评估结果

### 04 · Agent Lightning ｜ 请求重发会多创建一个任务吗？

读 [同一 rollout ID 重复入队测试](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/tests/server/test_endpoints.py#L213)。按 [验证记录](CHECKS.md) 运行服务接口测试，观察同一个客户端 ID 发两次请求后，记录里有几个任务。对照 [服务端存储](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/agentlightning/server/store.py) 找到任务存放位置。

**自测**　画出第一次响应丢失、客户端重试这两步，标出服务进程重启后需要重新验证的假设。仓库实测覆盖进程内接口。[Calc-X 训练入门](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/docs/01-quick-start.md) 是后续练习，需准备数据、训练依赖和一张 A100。

### 05 · rLLM ｜ 怎样读懂第一次评估？

准备 Python 3.10+，按 [CLI 快速入门](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/docs/quickstart-cli.mdx) 安装 rLLM，运行 `rllm model setup`，先用 `rllm dataset inspect gsm8k -n 3` 看题目，再用 `rllm eval gsm8k --max-examples 20` 做小规模评估。模型服务可能计费，连接已有的兼容推理端点时同时指定 `--base-url` 和 `--model`。

**自测**　保留模型名、样本数、正确率和执行错误数。若请求失败，指出需要检查哪条记录才能区分答错题和没有拿到答案。进一步读 [AgentFlow 重试逻辑](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/engine/agentflow_engine.py#L458)，分别标出 CLI 评估和训练引擎的代码路径。

## 第三站 · 训练失败后还能用哪些状态

### 06 · AReaL ｜ 哪个检查点真的能恢复？

把 [中文快速入门](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/docs/zh/tutorial/quickstart.md) 和 [GSM8K GRPO 配置](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/examples/math/gsm8k_grpo.yaml) 放在一起。这个快照的文档举例写 Qwen2，配置中的模型是 Qwen2.5-1.5B-Instruct，默认 1 节点 8 卡。先记下最终生效的参数和命令行覆盖项。

**自测**　从 [检查点指针测试](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/tests/test_checkpoint_pointer.py) 找出新一代写入尚未发布时，读取方使用哪一代。仓库实测了临时目录下的指针行为。实际作业需要另查恢复开关、保存周期和控制器模式。

### 07 · slime ｜ 采样完成后训练中断，能省掉哪一步？

按 [官方实验指南](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/docs/zh/get_started/experiment-guide.md) 画出 SGLang 生成、验证器打分、Megatron 更新、权重同步的顺序。比较两种 GPU 布局，并在更新阶段标一个故障点。交互演示不会启动 GPU 训练。

**自测**　对照 [训练回放实现](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/slime/ray/training_recovery.py#L263)，列出回放前必须保留的数据和对 Ray 集群的要求。解释为什么模型检查点本身无法回答“刚才那一批回答还在不在”。

## 第四站 · 把模型、工具和环境连起来

### 08 · OpenRLHF ｜ 一次动作怎样变成奖励？

从 [多步环境示例](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/examples/python/agent_func.py) 追踪 `reset → step → done`。示例在终止时随机给分。设计一条确定性规则，例如最终答案与指定标签匹配得 1 分，答错得 0 分。

**自测**　为答对、答错、评分请求超时分别写出预期记录。再看 [远程奖励调用](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/openrlhf/utils/agent.py#L290)，找到区分缺失值与合法零分的位置。读示例无需训练，完整训练另需数据、GPU 和分布式依赖。

### 09 · ROLL ｜ 环境卡住时，谁负责结束这一局？

按 [Agentic Pipeline 指南](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/docs_roll/docs/User%20Guides/Pipeline/agentic_pipeline_start.md) 和 [FrozenLake 配置](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/examples/qwen2.5-0.5B-agentic/agent_val_frozen_lake.yaml)，手写一局的观测、动作、回报和终止原因。该配置映射到 8 张 GPU，纸上推演无需启动集群。

**自测**　把下一次环境响应改成“长时间没有返回”，读 [调度器超时监测](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/distributed/scheduler/rollout_scheduler.py#L154)。分别标出打印告警和实际回收任务的证据。这段监测代码只能证明会发出告警。

### 10 · Laminar ｜ 掉线的推理副本何时能重新接单？

读 [SWE 训练方案](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/recipes/swe/README.md) 和 [副本生命周期](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/multi_version_rollout/lifecycle.py#L34)。画两份推理副本、一个路由器和训练端，沿着一个故障副本依次标出隔离、重建、加载权重及恢复流量。

**自测**　如果进程活着却加载了旧权重，下一条请求应该发给谁？找出判断所需的版本信息。官方 SWE 示例使用 8 节点共 64 卡，需共享存储和沙箱等设施。这一节只做架构推演。

### 11 · Belayer ｜ 工具执行到一半，文件多写了一次吗？

先读 [副作用一致性测试](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/tests/test_validate_swe_checkpoint_correctness.py#L31)。假设第 2 步只应写一行日志，实际却写了两行，另一个文件消失，第 3 步只留下开始标记。预测这三种异常会触发哪些断言。

```bash
python3 labs/fetch_sources.py --all
python3 labs/fetch_sources.py --all --check
python3 -IB frameworks/Belayer/swe-rl/tests/test_validate_swe_checkpoint_correctness.py
```

**自测**　预期 9 项测试通过，能将三种异常分别对应到 `duplicate_effect`、`lost_effect`、`partial_effect`。本仓库实测的是模拟数据的检测逻辑。真正恢复进程及文件系统还需要按 [原项目说明](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/README.md) 准备 Linux、Docker、CRIU 和相关权限。

## 读完后，做一次跨项目复盘

把第 01 节的问题再改一个条件。第 2 条会话执行的工具已经写了文件，系统却没来得及记录完成标记。依次回答三个问题。

1. **verl 和 TransferQueue** 能识别哪些已经保存的结果？
2. **Agent Lightning** 的同一任务 ID 能在什么范围内避免重复入队？
3. **Belayer** 要看哪些文件证据才能发现动作被重复执行？

把答案写成一张表，列出每层保存的状态、故障后可用的证据、仍可能重复的工作。各项目有各自的运行环境，这是一道设计比较题。更多源码和配置条件见 [可靠性导读](RELIABILITY.md)。
