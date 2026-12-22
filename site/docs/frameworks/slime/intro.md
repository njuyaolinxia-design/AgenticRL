---
id: intro
title: "slime · 训练中断后，哪批回答可以免生成？"
sidebar_label: "slime 入门"
description: "从模型检查点和采样回放两条进度线入手，手算恢复批次，复核 slime 的数据保留条件、提交顺序与重启边界。"
---

生产一批回答花了 80 秒。训练刚走到一半，显存耗尽。重启后还得再花 80 秒请模型重写这些回答吗？

先把工作拆成两件事。**生成**产生回答、词元和评分等数据。**训练**用这些数据修改模型参数。前一件能否省下，要看采样数据还能不能用。后一件要从哪儿继续，要看模型与优化器保存到了哪一步。

本节对应 slime 提交 `7acc8813` 的 Megatron 训练恢复路径。80 秒是为算账假设的耗时。无需 GPU 就可以做下面的判断题和模拟。

## 1. 在上游测试里画两条进度线

打开[检查点提交测试](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/tests/test_training_recovery.py#L443-L458)。为方便对照，批次从 0 开始编号。测试先给 0、1、2 三批都保留了原始数据和转换后的训练数据，然后执行以下操作。

```python
recovery.checkpoint_committed(1)
assert set(recovery.batches) == {2}
assert recovery.checkpoint.start_rollout_id == 2
```

| 批次 | 生成结果已保存 | 已提交的模型是否包含这次更新 | 恢复时做什么 |
| --- | --- | --- | --- |
| 0 | 是 | 是 | 可释放回放数据 |
| 1 | 是 | 是 | 可释放回放数据 |
| 2 | 是 | 否 | 从保留的数据重放训练 |

第 2 批即便在故障前已经算完梯度，只要对应模型状态还没有可靠提交，恢复到第 1 批时就要再训练它。单靠“训练函数已经返回”的日志无法免掉这一步。

## 2. 把恢复点前移，重新估算代价

在 macOS、Linux 或 WSL 终端运行以下 Python 3 教学模型。假设同一会话下 0 到 6 共七批数据完整、能取回，每批重新生成需要 80 秒，重新训练需要 20 秒，各批依次执行。暂不计恢复加载、通信或生成与训练重叠。

```bash
python3 - <<'PY'
for committed in (4, 5, 6):
    replay = list(range(committed + 1, 7))
    print(committed, replay, len(replay) * 20, len(replay) * 80)
PY
```

```text
4 [5, 6] 40 160
5 [6] 20 80
6 [] 0 0
```

第一行表示模型只保存到第 4 批，第 5、6 批各重训一次，需 40 秒。与把这两批重新生成再训练相比，可省下 160 秒的生成工作。真实墙钟时间还取决于流水线重叠和读取速度。

<details>
<summary>第 5 批已经找不到了，第 6 批还在，能直接从第 6 批开始吗？</summary>

这样会跳过第 5 批对模型的更新，训练轨迹已变。应先找对应的队列回执、原始生成数据和转换结果。如果缺失无法弥补，就要选择能一致恢复的模型和数据进度，明确记录哪些工作需要重新采样。上面的时间估算此时失效。

</details>

## 3. 沿着数据释放顺序检查实现

1. 读 [training_recovery_enabled](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/slime/ray/training_recovery.py#L29-L57)。检查是否使用内部推理集群、Megatron 和能留住批次的存储。启用旧的容错标志本身无法满足全部条件。
2. 搜 [remember_raw 和 remember_converted](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/slime/ray/training_recovery.py#L366-L424)，对照原始采样结果和处理后的训练输入。再读 [persist](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/slime/ray/training_recovery.py#L263-L294)，看恢复日志怎样先写临时文件，再替换旧文件。
3. 到 [checkpoint_committed 和 release_batches](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/slime/ray/training_recovery.py#L431-L457)。恢复起点设为已提交编号加一。新的保留范围先写进日志，再释放底层数据。若反过来，故障时日志可能还指向已被清掉的批次。

## 4. 真机重启前，先确认这四件事

对照[官方中文容灾指南](https://github.com/THUDM/slime/blob/7acc88139631af1678dddb2abf7430c29135d26e/docs/zh/advanced/fault-tolerance.md)，按这份快照逐项核对。

- **会话**　原 Ray 集群与推理服务仍存活。训练失败后需向同一集群重新提交训练任务，沿用会话标识。整个集群消失时不能沿用上面的回放承诺。
- **数据**　首次运行已使用 straw 持久化数据，或使用包含 `{rollout_id}` 的调试数据路径模板。故障发生后才打开保存开关，不能补回之前丢失的批次。
- **模型**　核对 `torch_dist` 检查点、调度器、随机数状态和有状态优化器的历史。使用无状态 Adam 时另查调度器状态文件。
- **配置**　保持模型、采样规则、奖励处理和全局批量一致。允许调整的并行布局也可能影响随机数或浮点顺序，继续训练不等于逐位复现。

下一步看 [Laminar 的副本隔离](/docs/frameworks/laminar/intro/)，把“训练进程消失”和“推理副本掉线”分开处理。
