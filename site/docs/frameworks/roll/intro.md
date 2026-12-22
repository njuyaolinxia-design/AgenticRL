---
id: intro
title: "ROLL · 环境卡住了，告警之后谁来收尾？"
sidebar_label: "ROLL 入门"
description: "跟踪 ROLL 的环境监控器、提交时间和 GEMRunner 的两种失败路径，在普通电脑复算告警的触发边界。"
---

有 16 个环境并行做题。15 个已经交卷，最后一个还在等工具响应。日志里出现 `Detected 1 hung envs`，现在可以立即把这个位置分给下一道题吗？

先别急着派活。需要分别查到**超时被发现、任务停止、资源已回收**的证据。打开 ROLL 的固定提交 `344f0838`，我们只沿着一个环境的一局游戏往下追。

## 1. 找出两个时间戳

[调度器中的 EnvActivityMonitor](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/distributed/scheduler/rollout_scheduler.py#L63-L115) 用组号、环境号和局号区分每次尝试。`record_episode_start` 记录领到任务的时刻，`record_activity` 在提交采样结果时记录提交时刻。收到退出信号时会清理跟踪信息。

点开[监控配置](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/pipeline/agentic/agentic_config.py#L177-L182)，这版的默认扫描间隔是 30 秒，超时阈值是 3600 秒。它关心的是从开始到提交的时间差。环境可能正在认真工作，只是还没交卷。

## 2. 还原一次扫描

读[扫描和输出日志的函数](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/distributed/scheduler/rollout_scheduler.py#L143-L206)。核心是这两层判断，后面的动作是收集超时条目并打印警告。

```python
if submit_time is None:
    inactive_time = now - start_time

    if inactive_time > self.hung_timeout:
        # 后续按组收集超时条目
        ...
```

这里是严格大于。假设开始时刻为第 0 秒，扫描刚好发生在每个 30 秒整点，第 3600 秒会告警吗？在 macOS、Linux 或 WSL 终端粘贴一段纯 Python 模拟。`None` 表示此刻还没有提交记录。

```bash
python3 - <<'PY'
def scan(now, submitted, start=0, limit=3600):
    return submitted is None and now - start > limit

for now in (3570, 3600, 3630):
    print(now, scan(now, None), scan(now, 3500))
PY
```

预期第一列是扫描时刻，第二列是一直没交卷的环境，第三列是第 3500 秒已交卷的环境。

```text
3570 False False
3600 False False
3630 True False
```

如果第 3610 秒才提交、下次扫描仍在第 3630 秒，扫描时已经有提交时间，这次也不会报挂起。因此没有警告不能证明每次等待都低于阈值。真实扫描还受启动时刻与事件循环调度影响。

## 3. 从告警追到结果，找两个容易混淆的出口

在监控函数末尾搜 `logger.warning`，这里能找到组号、环境号和局号。它没有在这一段直接终止卡住的进程。再切到 [GEMRunner 的工具交互](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/pipeline/agentic/agent_runner/gem_runner.py#L92-L133)。假设前两步一共拿了 0.4 分。

| 第三步发生的事 | 对应逻辑 | 这个入口交出的结果 |
| --- | --- | --- |
| 抛出 `httpx.HTTPError` | 走捕获异常的分支 | `Failed`，总分 0，仍有先前的逐步得分 |
| 正常返回的 JSON 里有 `error` | 跳出循环后走汇总分支 | `Finished`，累计分仍是 0.4 |

因此汇总“正常结束”时，还要核对原始响应和停止原因。再看[代理环境管理器](https://github.com/alibaba/ROLL/blob/344f0838734a18def8f60a27e4b965b63cca9afe/roll/pipeline/agentic/env_manager/proxy_env_manager.py#L387-L410)，当没有轨迹样本时，它会构造一个响应掩码为 0 的占位样本。不要把占位条数当作模型做了多少次有效动作。

## 4. 给你的值班记录加三个检查点

<details>
<summary>同一个环境连续三次告警，是三个故障吗？现在能不能把机器交给下一局？</summary>

先用组号、环境号、局号去重。一次未提交的尝试可以被多次扫描发现。再找执行端停止或取消的确认，查沙箱进程是否退出、资源是否释放，最后核对队列是否已接纳下一局。只凭告警数量无法推出故障数量或回收成功率。

</details>

本节复算监控判据并读固定版本的两个代码路径，没有启动 Ray、沙箱或训练。后续可以到[系统实战第三节](/systems/3/)，把一个环境长时间占住位置造成的影响，与训练端处理不过来形成的积压区分开。
