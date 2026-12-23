---
title: 训练与推理如何共享卡、切换权重？
sidebar_label: 04 · 混合引擎与权重同步
description: 同一笔资源预算下选共卡或分离，手算权重重分片并设计可核对的版本发布流程。
---

import Term from '@site/src/components/Term';

[工程进阶](/infra/)　·　第二篇　·　建议先读[并行与显存](./parallel.md)

训练端（Actor）刚用 A 到 D 完成更新，<Term id="parameter">参数</Term>从 v7 变成 v8。推理端（<Term id="rollout">Rollout</Term>）还有几条 v7 的回答没写完。下一道题怎样拿到正确版本？先决定谁占哪些卡，再决定谁给谁传哪些字节。

## 1. 共卡与分离都算一次

一套训练和推理协同运行的实现常被叫作混合引擎（Hybrid Engine）。训练可选 FSDP 或 Megatron，推理可选 vLLM 或 SGLang。模型能否放得下、能否同时工作、版本可以差多少，是三个不同的约束。

| 教学测量假设 | 同 8 卡分时复用 | 分成 4 卡推理和 4 卡训练 |
| --- | --- | --- |
| 每批生成 | 8 秒 | 14 秒 |
| 每批训练 | 6 秒 | 11 秒 |
| 切换或传输 | 2 秒 | 1 秒 |
| 首批完整延迟 | 16 秒 | 26 秒 |

假设分离后允许下一批与上一批重叠，权重发布 1 秒完全串行，稳态每批约 `max(14,11)+1=15` 秒。连续十批计入启动和排空，共约 `26+9×15=161` 秒。共卡则是 `10×16=160` 秒。**稳态吞吐略好，短任务仍可能更慢。** 如果严格要求每批都等上批的新权重，就不能套用重叠公式。

<details>
<summary>跑多少批，分离部署才能更早结束？先猜一个数。</summary>

生成第一批花 14 秒。中间每轮训练本批、生成下批，两件事重叠 11 秒，再等 3 秒生成结束，最后发布 1 秒。末批只剩训练和发布，共 12 秒。跑 n 批，分离耗时为 `14 + (n−1) × 15 + 12 = 15n + 11` 秒。共卡耗时为 `16n` 秒。11 批打平，12 批时分离才快 1 秒。

若还要等 2 秒检查新版权重，且每批都需要额外串行等待这 2 秒，分离变成 `17n + 11` 秒。假设共卡耗时不变，多跑也追不上。做真实对比时要让两边通过同样的质量和版本检查。可参考[一行计时日志的两个分母](/blog/timing-denominator/)确认统计范围。

</details>

## 2. 先画出显存峰值

共卡运行时，推理的 KV、训练的梯度和优化器状态可能争同一块空间。可行流程之一如下。

1. 停止接新请求，等在途请求结束，或保存能恢复的完整上下文。
2. 释放可重建的 KV，按引擎支持的模式让部分权重卸载到 CPU 或丢弃待更新的副本。分别记录休眠（sleep）前后显存。
3. 执行训练，写好版本号和需要发布的分片。训练峰值结束后释放临时张量。
4. 唤醒（wake up）推理引擎，装入权重，检查缓存失效、图与输出，再放行请求。

具体 sleep 等级的含义要看引擎版本。卸载 14 GB 到 CPU，若有效带宽 28 GB/s，单程至少约 0.5 秒，还要留主存。连续几轮记录 allocated、reserved 和设备空闲量。reserved 比 allocated 大可能只是分配器保留缓存，需结合分配失败时的内存快照判断碎片。

### 没有训练，为什么更新权重也会爆显存？

给一张卡留出 32 GiB 预算。此刻训练端还占 11 GiB，推理权重占 8 GiB，运行时另占 2 GiB。传输中还有一块 5 GiB 的临时缓冲区，推理要恢复 8 GiB 的 KV 缓存空间。把这些数字当作互不重复的教学估算，先猜哪一步会超预算。

```python
budget = 32
base = 11 + 8 + 2
scratch, kv = 5, 8
for name, extra in [
    ("传输中", scratch),
    ("提前恢复 KV", scratch + kv),
    ("释放缓冲后恢复 KV", kv),
]:
    peak = base + extra
    print(name, peak, "GiB，余量", budget - peak)
```

```text
传输中 26 GiB，余量 6
提前恢复 KV 34 GiB，余量 -2
释放缓冲后恢复 KV 29 GiB，余量 3
```

第二行只比第三行早做了一件事，临时缓冲还没退场就给 KV 分配空间。这里的负数表示申请量超出预算，真实设备可能在申请时就报显存不足。**把 `kv` 改成 12 再试。** 即使等到最后也需要 33 GiB。此时调整顺序已经不够，还得减小 KV 预算或卸载部分常驻状态。

### 在 verl 源码里找到这次交接

固定 `c147f56`，沿 [`update_weights` 的模式选择](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/workers/engine_workers.py#L831-L890) 往下读。练习选 `naive`、vLLM、开启 `free_cache_engine`，先忽略 LoRA。其他后端可能由 `checkpoint_engine.send_weights` 接管，别把下面的顺序套给所有部署。

1. [恢复权重空间](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/workers/engine_workers.py#L892-L912)。搜 `After resume weights`。此刻只有放参数的位置，尚不能凭这行日志宣布 v8 可用。
2. [写入权重并清理训练端](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/workers/engine_workers.py#L928-L939)。搜 `After update_weights`。之后会按配置卸载模型，同步本设备并清理缓存。
3. [各训练进程会合再恢复 KV](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/workers/engine_workers.py#L941-L948)。搜 `barrier`。本卡清理完成时，另一张卡可能还在传输。让参与进程都到达这里，再唤醒 KV，可以避免让慢卡撞上第二行的峰值。

找出最后到达的进程，分别记录每张卡到达会合点的时间和显存余量。若某张卡等得最久，它可能最早就做完了。继续查最后到达者的传输与卸载耗时，才能解释其他卡为什么在等。

## 3. 用八个数手拆一次 Resharding

想象训练端把一个 2×4 的矩阵按行分成两份，推理端按列切成两份。训练进程 0 有 [0,1,2,3]，进程 1 有 [4,5,6,7]。推理进程 0 要前两列，进程 1 要后两列。把第一行整行发给推理进程 0，形状可能对，内容却错了。

```python
rows = [[0, 1, 2, 3], [4, 5, 6, 7]]
shards = [[row[i:i+2] for row in rows] for i in (0, 2)]
assert shards[0] == [[0, 1], [4, 5]]
assert shards[1] == [[2, 3], [6, 7]]
assert [a+b for a,b in zip(*shards)] == rows
```

真实 FSDP 分片可能是展平后的区段。先把参数名、全局形状、精度与局部偏移对齐，再决定是逐层收集后广播，还是把交集切片点对点发到目标。NCCL Broadcast 从源 rank 给同组成员发送同一段数据，**不会自动完成行切换列切**。同机且满足设备、进程和生命周期要求时也可用 CUDA IPC 共享设备内存。发送端不能在接收端还没用完时复用缓冲区。

## 4. 发布前怎样防止半新半旧

把新权重填回已有执行结构常称 refit。CUDA Graph 回放依赖捕获时的地址与执行假设。若引擎支持，在完成旧请求并同步相关流后，将同形状、同布局的新内容复制到稳定的缓冲区。若更换地址、布局、量化格式或捕获条件，按引擎要求重建执行图。单纯替换 Python 对象引用不保证回放读到新值。

**验收方法**　记录版本、每个分片实际收到的形状、摘要与完成事件。用相同输入对照 v8 的基准 logprob，检查各副本是否一致，再统一切换路由。故意延迟最后一片，验证没有任何未就绪的副本收到 v8 请求。若超时，继续让健康的旧版服务符合旧版约束的请求，或者明确拒绝，不要只改标签。

继续读 [HybridFlow](https://arxiv.org/abs/2409.19256)、[vLLM Sleep Mode](https://docs.vllm.ai/en/latest/features/sleep_mode/)、[权重更新接口](https://docs.vllm.ai/en/latest/training/weight_updates/) 和 [PyTorch CUDA Graph 注意事项](https://docs.pytorch.org/docs/stable/notes/cuda.html#cuda-graphs)。回到[第五节代码](/systems/5/#code)检查版本路由。
