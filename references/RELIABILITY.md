# Agentic RL 可靠性源码导读

[问道 AI Infra](https://njuyaolinxia-design.github.io/ai-infra-wendao/) · [在线恢复实验](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/labs/verl-reissue/) · [verl 入门](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/frameworks/verl/intro/) · [Uni-Agent 入门](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/frameworks/uni-agent/intro/) · [技术博客](https://njuyaolinxia-design.github.io/ai-infra-wendao/blog/) · [学习路线](LEARNING_PATHS.md)

2026-12-21 · [源码拉取脚本](../labs/fetch_sources.py) · [完整提交与子模块版本](../labs/frameworks.lock.json) · [验证记录与复现](CHECKS.md)

先看一个实际问题。**一个 prompt 采样四次，已成功两次，Driver 这时退出。重启后要重新跑几次？** 这取决于采样队列里保存了什么，以及恢复端能否识别已完成的会话。只看模型的 `global_step` 无法回答这个问题。

这里把可靠性分为四类。训练进程能否从一致的状态继续，采样请求或推理副本故障后需要重做多少工作，工具执行过的副作用能否恢复，以及基础设施错误会不会变成训练信号。下表给出各项目最值得读的一条路径。所有结论对应版本清单中的提交和文中指明的配置。

| 要调查的问题 | 上游和本地提交 | 关键源码 | 最容易漏掉的条件 |
|---|---|---|---|
| 单条会话失败如何影响同组样本 | [Uni-Agent](https://github.com/verl-project/uni-agent) `e7e5ddf` | [会话汇总与写队列 L786](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/framework/framework.py#L786) | 组成功只要求至少一条会话成功 |
| Driver 重启后哪些会话重跑 | [verl](https://github.com/verl-project/verl) `c147f56` | [异步重发 L1205](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L1205) | 依赖队列快照、完成标记和执行端识别补发数量 |
| 队列快照写到一半怎么办 | [TransferQueue](https://github.com/Ascend/TransferQueue/tree/v0.1.12) `b6baf34` | [目录切换与回滚 L1493](https://github.com/Ascend/TransferQueue/blob/b6baf34eec35038564dfee47fdf5bc93827aee78/transfer_queue/interface.py#L1493) | 只覆盖队列内部状态 |
| 如何隔离坏副本并重新接流量 | [Laminar](https://github.com/verl-project/laminar) `3503260` | [副本恢复 L34](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/multi_version_rollout/lifecycle.py#L34) | 该路径要求独立推理副本 |
| 如何防止选到半成品检查点 | [AReaL](https://github.com/areal-project/AReaL) `0d9916e` | [发布 LATEST L246](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/checkpoint_pointer.py#L246) | 恢复默认关闭，发布协议受控制器模式限制 |
| 训练 OOM 后能否复用已完成的采样 | [slime](https://github.com/THUDM/slime) `7acc881` | [训练回放 L263](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/slime/ray/training_recovery.py#L263) | 提前保留数据，同一个 Ray 集群上重提 |
| 重复 POST 会不会再跑一份任务 | [Agent Lightning](https://github.com/microsoft/agent-lightning) `3c7741d` | [按 ID 入队 L95](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/agentlightning/server/routes/rollouts.py#L95) | 进程内记录存活期间有效 |
| 轨迹和模型请求记录对不上怎么办 | [rLLM](https://github.com/rllm-org/rllm) `61cbf29` | [整条任务重试 L458](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/engine/agentflow_engine.py#L458) | 本地和远端处理不同 |
| 奖励服务不可达会得到什么分数 | [OpenRLHF](https://github.com/OpenRLHF/OpenRLHF) `69686e5` | [单轮奖励调用 L290](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/openrlhf/utils/agent.py#L290) | 远程请求耗尽后可能保留缺失值 |
| 环境卡住是否会被自动回收 | [ROLL](https://github.com/alibaba/ROLL) `344f083` | [超时监测 L154](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/distributed/scheduler/rollout_scheduler.py#L154) | 这段监测代码只发警告 |
| 写文件后容器崩了如何避免重复写入 | [Belayer](https://github.com/Zhou-jiecheng/Belayer) `9102256` | [回退环境与轨迹 L904](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/generate_with_swe_remote.py#L904) | 研究原型，自动回滚接在显式注入故障路径上 |

## 1. 先把 Driver 崩溃的例子跑通

假设单进程训练只保存步数，在第 3 步保存、第 5 步退出，恢复时从第 4 步重新计算。实际训练还要处理模型、优化器、数据游标以及已经发出但尚未训练的样本。

准备 Git 和 Python 3.10+。已经克隆课程仓库的读者只需在仓库根目录运行最后两行。首次执行会把固定版本的上游源码下载到根目录的 `frameworks/`。

```bash
git clone https://github.com/njuyaolinxia-design/ai-infra-wendao.git
cd ai-infra-wendao
python3 labs/fetch_sources.py
python3 labs/compare_verl_recovery.py
```

这个[对照实验](../labs/compare_verl_recovery.py)直接提取本地两版 verl 的重发方法，用内存字典模拟已经加载好的 TransferQueue，用列表记录分发请求。无需 GPU、Ray 或安装训练框架。默认只拉取实验所需的三份源码。要查看全部项目，运行 `python3 labs/fetch_sources.py --all`。用 `python3 labs/fetch_sources.py --all --check` 可离线核对各仓库的来源和提交。

假定异步训练在第 5 步恢复，一组从第 4 步开始的 prompt 仍是 `running`，原会话 0、2 完成，1、3 未完成。下表是实测的分发决策。

| 代码与队列状态 | 保留原会话 | 需要再采样 | 恢复后组的版本 |
|---|---|---:|---:|
| Uni-Agent 所固定的 verl `769b3e6` | 无 | 4 | 5 |
| 主线 verl `c147f56`，有会话完成标记 | 0、2，重新编号为 2、3 | 2 | 4 |
| 同一主线，有轨迹数据但没有完成标记 | 无 | 4 | 5 |

**读取顺序**

1. [旧版 PPOTrainer L993](https://github.com/verl-project/verl/blob/769b3e600203af5257caad7b7cdb4588b75e4e2e/verl/trainer/ppo/v1/trainer_base.py#L993) 加载队列，找出 `pending/running` 组，清掉组内旧轨迹并重新分发整个 prompt。已处于终态的组不走该分支。对照[旧版测试 L209](https://github.com/verl-project/verl/blob/769b3e600203af5257caad7b7cdb4588b75e4e2e/tests/trainer/ppo/v1/test_reissue_inflight_on_cpu.py#L209)。
2. [主线的键和状态定义 L14](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/tq_schema.py#L14) 区分 prompt、session 和 trajectory。[重发方法 L1205](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L1205) 只认 `SESSION_FINISHED`，把可复用的会话排到尾部，用 `__rollout_n__` 指定前面需要补的数量。保留旧样本时也保留组的旧版本，避免样本看起来过新。见[上游重复恢复测试 L285](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/tests/trainer/ppo/v1/test_reissue_inflight_on_cpu.py#L285)。
3. [Uni-Agent 的兼容判断 L158](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/framework/framework.py#L158) 检查后端是否提供 `tq_schema`。支持时，[先写轨迹，再标记会话完成 L838](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/framework/framework.py#L838)，并[读取每组的补发数量 L707](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/framework/framework.py#L707)。固定的子模块缺少这个协议。主线和固定版还存在 [工具模块导入路径](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/framework/framework.py#L30) 差异，实验没有把两个主仓库直接联装。

这里的“重发”是从 prompt 发起新会话。已经执行的工具动作、正在运行的 Python 调用栈和容器进程并不会随这条请求恢复。若外部服务曾经接收过写操作，需独立核对幂等键或执行日志。

## 2. verl 的保存顺序和中断窗口

- **先核对开关。** [PPO 默认配置 L217](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/config/ppo_trainer.yaml#L217) 中 `trainer.save_freq=-1`、`trainer.resume_mode=auto`。[V1 默认是同步模式 L281](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/config/ppo_trainer.yaml#L281)。需要定期保存就把频率设成正值，例如 `trainer.save_freq=10`，重启时指向同一个 `trainer.default_local_dir`。`auto` 只负责启动时查找，并不会重启进程或打开定期保存。
- **保存哪些状态。** [Actor 默认配置 L172](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/config/actor/actor.yaml#L172) 包含 model、optimizer、extra。[Trainer L1048](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/trainer_base.py#L1048) 依次请求保存 Actor、可选 Critic、数据加载器，然后在同步保存路径写 `latest_checkpointed_iteration.txt`。`async_save` 为真时跳过这里的指针写入，改看 [Megatron 完成逻辑 L1115](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/workers/engine/megatron/utils/checkpoint_manager.py#L1115)。[保存回调 L49](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/checkpoint_callback.py#L49) 明确允许回调时写盘仍在进行。
- **从哪里恢复。** [查找函数 L313](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/utils/misc/fs.py#L313) 读取指针文件。指针或所指目录不存在时返回空，`auto` 会从头训练。空文件或非整数会在解析时报错。这里没有遍历目录找次新版本的逻辑。[同步加载器 L434](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L434) 保存游标，[异步加载器 L883](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L883) 另存 `transfer_queue/`。异步恢复缺 `data.pt` 会报错，缺队列目录则告警并跳过在途恢复。见[缺失文件测试 L789](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/tests/trainer/ppo/v1/test_streaming_dataloader_actor_on_cpu.py#L789)。
- **检查半写入。** 两版 [requirements.txt L28](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/requirements.txt#L28) 都固定 TransferQueue 0.1.12。[保存接口 L1426](https://github.com/Ascend/TransferQueue/blob/b6baf34eec35038564dfee47fdf5bc93827aee78/transfer_queue/interface.py#L1426) 先写临时目录，再用 `.old` 保留旧目录。[加载接口 L1515](https://github.com/Ascend/TransferQueue/blob/b6baf34eec35038564dfee47fdf5bc93827aee78/transfer_queue/interface.py#L1515) 能在目标消失且 `.old` 存在时回滚。注意上层 verl 在调用前先判断目标目录存在。如果覆盖同一路径时恰好中断在两次改名之间，这个检查可能让底层回滚分支没有机会执行。这是根据调用顺序推断的故障窗口，正常按新 step 建目录时不触发。见[队列测试 L406](https://github.com/Ascend/TransferQueue/blob/b6baf34eec35038564dfee47fdf5bc93827aee78/tests/e2e/test_checkpoint_e2e.py#L406)。
- **区分暂停续写和进程崩溃。** [异步 LLM 客户端 L317](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/workers/rollout/llm_server.py#L317) 收到 `abort/aborted` 后使用已返回 token 继续生成，扣除剩余预算。前缀保存在活客户端里。另看[长度测试 L123](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/tests/workers/rollout/test_llm_server_response_length_cap_on_cpu.py#L123) 和[过期样本处理 L1109](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L1109)。[默认策略 L338](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/config/ppo_trainer.yaml#L338) 是跨度超过 8 个版本就丢弃，同步补齐全失败组的开关默认关闭。

## 3. Uni-Agent 的失败边界

| 故障 | 处理和配置 | 适合打断点的位置 |
|---|---|---|
| 同一 prompt 有会话抛错 | 普通异常按会话隔离。至少一次成功则 prompt 标记 `finished`，全部失败则为 `failure`。批内成功输出为零才触发汇总异常。取消等控制流异常继续上抛。 | [批次 L685](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/framework/framework.py#L685) · [同组部分成功测试 L1599](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/tests/uni_agent/framework/test_generate_sequences_on_cpu.py#L1599) |
| Runner 卡死 | `agent_runners.<name>.session_timeout_seconds` 默认未设。此版本只在 `dispatch_mode=ray_task` 的等待分支限时，默认 `inline_async` 直接等待。超时先取消，最多等 30 秒再尝试强杀，随后中止 Gateway 会话。 | [分支 L999](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/framework/framework.py#L999) · [取消 L1148](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/framework/framework.py#L1148) · [配置示例 L181](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/examples/multi_policy/config/multi_policy.yaml#L181) · [测试 L1923](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/tests/uni_agent/framework/test_generate_sequences_on_cpu.py#L1923) |
| 客户端重复请求 | 默认 `coalesce_reserved_exact_requests=true`。同一会话内相同的在途请求共享一次生成。主请求失败会通知等待者并释放占用。完成后的重试、跨会话请求、工具写入不享有此去重。 | [会话锁和等待者 L317](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/gateway/session/session.py#L317) · [失败清理 L534](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/gateway/session/session.py#L534) · [测试 L1084](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/tests/uni_agent/gateway/test_session_multiple_chains_on_cpu.py#L1084) |
| 沙箱启动失败或被取消 | `Sandbox.__aenter__` 默认共尝试 3 次，启动超时默认 600 秒，失败时先清理。取消时保护清理并继续传播取消。已发出的命令不会被这段逻辑自动重试。 | [生命周期 L431](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/sandbox/base.py#L431) · [重复取消测试 L26](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/tests/uni_agent/sandbox/test_startup_cleanup.py#L26) |
| 命令执行异常 | 在排除致命错误后，超时转退出码 -1。其他异常在沙箱存活时可转 127，死亡时上抛。这会影响 Agent 是否把错误当作一条环境观察。 | [exec L500](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/sandbox/base.py#L500) · [错误分类测试 L72](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/tests/uni_agent/sandbox/test_exec_error_policy.py#L72) |
| 奖励服务返回异常值 | 在 RewardLoopWorker 路径，末段轨迹的得分用于整个会话。缺 `reward_score`、NaN 或 Inf 会触发异常。合法的零分仍可通过。 | [校验 L1316](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/framework/framework.py#L1316) · [测试 L805](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/tests/uni_agent/framework/test_generate_sequences_on_cpu.py#L805) |

建议按 `uid` 联查实际成功会话数、失败原因、未完成 episode 数和有效训练 token 数。特别是做 GRPO 时，若长轨迹更容易超时，只看 `finished` 比率会掩盖组内样本减少和分布偏移。

## 4. 其他实现怎么选

### 训练进程、推理副本与环境恢复

**AReaL 适合研究新检查点何时可以对外可见。** [配置 L3801](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/api/cli_args.py#L3801) 默认 `recover.mode=disabled`、`retries=3`。使用 `on/auto` 时还要配保存周期，如 `freq_steps`。[Ray launcher L1025](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/infra/launcher/ray.py#L1025) 对符合条件的失败做有限重试。[版本指针 L246](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/checkpoint_pointer.py#L246) 验证分代目录，拒绝指针倒退，写临时文件、刷盘、替换 `LATEST` 后才清理旧代。[控制器判断 L203](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/recover.py#L203) 将此分代协议限制在单控制器且非多 rank 路径，明确拒绝 GatewayTrainController v2。[恢复 L486](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/recover.py#L486) 将推理版本对到 `global_step+1`。重点看[新目录未提交测试 L48](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/tests/test_checkpoint_pointer.py#L48)。

**slime 适合研究训练失败后能否复用 rollout。** 对内部推理集群，[健康检查 L133](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/slime/utils/health_monitor.py#L133) 移除异常引擎，[Megatron 更新前 L629](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/slime/backends/megatron_utils/actor.py#L629) 补建。训练失败回放另有[使用条件 L29](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/slime/ray/training_recovery.py#L29)，包括内部 Megatron、straw 或带 `{rollout_id}` 的调试数据、兼容的模型与优化器断点。保留同一 Ray 集群和会话，重新提交训练作业，复用生成结果与处理过的奖励，重训最近已提交模型之后的批次。改变并行布局可能改变数值结果。见[中文说明](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/docs/zh/advanced/fault-tolerance.md) 和[回放数据释放测试 L443](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/tests/test_training_recovery.py#L443)。

**Laminar 适合研究推理副本掉线。** [路由隔离 L34](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/multi_version_rollout/lifecycle.py#L34) 后，[副本重建 L217](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/llm_server/controller.py#L217) 从 Relay 或模型路径恢复，检查健康后才重新开放。共置引擎在此处拒绝恢复。[客户端 L296](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/llm_server_client.py#L296) 释放请求占用，在可恢复错误下退避重试，复用先前已返回的中断片段。普通路由和计划暂停的[默认等待预算 L95](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/train/config/async_rl_base.yaml#L95) 分别为 600 和 3600 秒。看[前缀测试 L407](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/tests/test_laminar_llm_server_client_on_cpu.py#L407) 和[重建失败隔离测试 L565](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/tests/test_multi_version_rollout_manager_on_cpu.py#L565)。[训练断点 L654](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/train/trainer.py#L654) 等 Actor 和 [prompt 游标 L299](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/train/dispatcher.py#L299) 都写完再切换指针。

**Belayer 适合研究有副作用的工具。** [论文](https://arxiv.org/abs/2608.14635) 讨论把容器文件系统、进程和对话恢复到同一执行位置。[服务端 L3083](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/server/swe_exec_server.py#L3083) 配合 [Docker 快照子模块](https://github.com/Zhou-jiecheng/docker-full-checkpoint/blob/dbafe57a3804ea56dd94d9ee59288f31773d3081/src/full_checkpoint/checkpoint.py#L41) 执行快照和恢复。[客户端策略 L226](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/generate_with_swe_remote.py#L226) 默认 `SWE_CHECKPOINT_POLICY=never`。在[显式故障注入分支 L1265](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/generate_with_swe_remote.py#L1265)，使用最近 ready 快照并回退消息和游标，无法恢复则重建环境。控制进程要存活，[外部卷和远程写入不在覆盖范围 L434](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/README.md#L434)。最值得借鉴的是[正确性验证工具 L1373](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/tools/validate_swe_checkpoint_correctness.py#L1373)，同时查恢复点和最终文件状态，识别重复、遗漏和半完成的操作。

### 服务重试与错误奖励

| 路径 | 实际失败行为 | 取证与测试入口 |
|---|---|---|
| Agent Lightning | 同 `rollout_id` 重新入队会复用现有对象，但存储是进程内字典。Proxy 对网络传输错误、超时、408/409/429 和 5xx 最多发 6 次。训练配置默认 rollout 超时 1800 秒，缺失最终奖励默认填 0。任务 FAILED 也是终态。 | [存储 L3](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/agentlightning/server/store.py#L3) · [重试 L186](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/agentlightning/server/proxy.py#L186) · [超时 L161](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/agentlightning/controller/local_reconciler.py#L161) · [奖励适配 L143](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/agentlightning/verl/rollout_adapter.py#L143) · [幂等测试 L213](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/tests/server/test_endpoints.py#L213) |
| rLLM | 本地默认共尝试 3 次，重跑整条工作流，重试前尽力删除旧 trace，耗尽默认抛出。训练时部分 trace 缺 token 或数量不足可能触发重试，完全无 trace 有单独的告警分支。远端未完成则赋零并记录 error。 | [配置 L37](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/trainer/config/rllm/base.yaml#L37) · [对齐 L130](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/engine/agentflow_engine.py#L130) · [远端 L123](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/engine/remote_agent_flow_engine.py#L123) · [训练和验证差异测试 L96](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/tests/engine/test_agentflow_engine.py#L96) |
| OpenRLHF | 单轮 HTTP 奖励请求每次超时 180 秒，同一 URL 最多尝试 5 次，间隔 1 秒。上层记录错误后 reward 和 scores 可能仍为 None。若缺本地奖励模型，后段可能抛错。PPO 的定期保存和加载按默认配置均关闭。 | [HTTP L332](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/openrlhf/utils/agent.py#L332) · [下游 L149](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/openrlhf/trainer/ppo_utils/experience_maker.py#L149) · [配置 L310](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/openrlhf/cli/train_ppo_ray.py#L310) · [状态恢复 L503](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/openrlhf/trainer/ppo_trainer.py#L503) · [指标测试 L135](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/tests/test_ppo_trainer.py#L135) |
| ROLL | 环境监控默认 30 秒扫描，3600 秒告警。GEMRunner 捕获 HTTP 异常时返回 Failed 和 0 分，若正常返回的 JSON 含 error 则跳出并以 Finished 累分。Proxy 有轨迹时应复核失败样本是否进入训练，无轨迹时创建 mask 为 0 的占位样本。 | [监测配置 L178](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/pipeline/agentic/agentic_config.py#L178) · [GEMRunner L94](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/pipeline/agentic/agent_runner/gem_runner.py#L94) · [样本构造 L375](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/pipeline/agentic/env_manager/proxy_env_manager.py#L375) · [调度测试入口 L110](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/tests/agentic/rollout/test_rollout_scheduler.py#L110) |
| verl 内置 ToolAgentLoop | 工具抛出的普通异常可转成错误文本和工具级 0 分，继续出现在对话中。工具分数和最终任务奖励要分开判断。 | [工具执行和资源释放 L463](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/agent_loop/tool_agent_loop.py#L463) |

建议把模型答错、推理服务不可用、工具超时、奖励缺失分别计数，沿着“错误 → 轨迹 → mask → 最终奖励 → 组内优势”逐步核对。以上都是对应入口的行为，具体训练器仍可能在下游过滤或重打分。

## 5. 接下来最有价值的故障实验

| 注入位置 | 验收条件 | 观察指标 |
|---|---|---|
| Actor 已保存，游标尚未提交时中断 | 重启只读完整的一代，Actor、Critic、游标与队列版本能相互核对 | 恢复 step、游标偏移、重复及遗漏的 uid |
| 同一组里两条成功后中断，再次在补发前中断 | 完成轨迹只保留一份。补发次数符合协议，保留轨迹的原策略版本不变 | `streaming_dataloader/reissued_groups`、各组实际补发条数、版本跨度 |
| 工具追加一行后丢失响应 | 恢复后的文件和对话前缀与无故障运行一致，追加操作只出现一次 | 重复、丢失、半写入次数及补算轮数 |
| 只对长轨迹注入奖励服务 503 | 能从日志区分基础设施故障和真实负样本，量化过滤或补零对组内优势的影响 | 按长度分桶的失败率、有效组大小、奖励均值和尾延迟 |

## 源码版本说明

运行 `python3 labs/fetch_sources.py --all` 后，`frameworks/` 包含 11 个独立浅克隆和 5 处已按父仓库提交初始化的子模块。除 TransferQueue 采用 verl 依赖的 `v0.1.12` 标签外，其余取各仓库当时的 main。ROLL 的 OCR、GenEval 和 Geo3K 共 6 个数据文件保留 Git LFS 指针，未下载模型和训练数据包。

阅读和运行要区分版本。[Uni-Agent 安装说明](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/docs/source/quickstart/installation.md#L17) 指向自带的 verl。[Laminar L263](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/pyproject.toml#L263) 另行固定两个分支仓库的提交，[rLLM L77](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/pyproject.toml#L77) 的 verl 依赖为 0.8.0，[Agent Lightning 安装说明 L22](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/docs/00-installation.md#L22) 列出适配版本。需要运行时按各自依赖隔离环境。本文未做跨仓集成或多机训练。
