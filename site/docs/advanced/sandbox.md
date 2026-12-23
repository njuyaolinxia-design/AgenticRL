---
title: 沙箱和判题服务如何扛住并发？
sidebar_label: 06 · 环境与评分服务
description: 按实际占用时间估算沙箱池容量，跟踪多轮工具请求，处理超时、限流、重复投递与判题降级。
---

import Term from '@site/src/components/Term';
import ReceiptChallenge from '@site/src/components/ReceiptChallenge';
import useBaseUrl from '@docusaurus/useBaseUrl';

[工程进阶](/infra/)　·　第二篇　·　先读[工具请求的配对](/systems/1/#code)

一次修补丁任务经过三条不同的队伍。模型等推理位，工具等<Term id="sandbox">隔离环境</Term>，提交后还得等判题。把三种等待都记作「生成慢」，很容易加错机器。

## 1. 一万次并发，需要一万个容器吗？

先问这个数字统计的是在线会话、活跃工具调用，还是必须保留本地状态的工作区。假设 10,000 个在线会话每 20 秒平均发起一次工具请求，稳定流量约 500 次/秒。每次占据执行位 0.4 秒，平均在用约 200 个执行位。希望平均使用率不超过 70%，至少估 286 个位。

```python
from math import ceil
for seconds in (0.4, 1.6):
    print(ceil(500 * seconds / 0.7))  # 286、1143
```

如果镜像拉取和初始化也占位，平均服务时间变成 1.6 秒，预算就会跳到 1,143。这个算法只估平均负载，未保证 P99。若每个会话都要保存一份可写文件系统，另算存储和租约，不能把工作区和执行位混为一谈。

## 2. 冷启动和隔离是两笔账

| 方案 | 能帮什么忙 | 上线前核对 |
| --- | --- | --- |
| Docker 容器 | 使用共享只读镜像层，每次尝试单独写入 | 容器与宿主共享内核。限制权限、挂载、网络与资源，防止跨任务读写 |
| gVisor | 用用户态内核承接许多系统调用，缩小直接暴露给宿主的接口 | 真实测试命令是否兼容，系统调用密集负载代价如何 |
| Firecracker | 用轻量虚拟机提供独立客体内核 | 宿主虚拟化支持、镜像维护、快照恢复后身份和随机状态是否正确 |
| Kubernetes | 管理调度、镜像、探针和资源回收，可配合隔离运行时 | Pod 进入 Running 后测试依赖是否就绪，资源配额与节点驱逐如何处理 |

先分别计时调度、拉取、挂载、进程启动、依赖就绪和首个工具回包。按镜像摘要预拉取常用层，保留预热的干净环境。冷启动与从热池领取必须分开报 P50/P99。看到毫秒级数据，先查它量的是哪一段。

**隔离练习**　任务 A 写一个独有的测试文件，完成后释放工作区。任务 B 领到同一执行位，在运行前检查它看不到 A 的文件、凭据和后台进程。若清理无法核验，隔离该实例并重建。执行不受信任的代码还要专门做威胁建模，不能把一个普通容器当作完整的安全边界。

## 3. 一次超时，为什么可能仍有程序在跑？

1. 调度器发出 `(attempt_id, turn, call_id, lease_id, deadline)`。前三项标识逻辑请求，租约标识当前持有者。模型在等待工具时可以让出计算位置，保留继续推理所需的上下文。
2. 分别限制每租户并发和全局在途数。满了就让上游等待，超出总截止时间就明确返回未执行。不要让大量请求无限驻留在内存中。
3. 客户端超时只说明没等到返回。向执行端发取消，终止任务拥有的进程组或容器，等子进程退出并回收，核对 CPU、内存、临时盘和租约。只释放等待协程可能留下仍在运行的孤儿进程。已退出却没被父进程收走的才叫僵尸进程。
4. 超时后到达的旧回执要按租约识别，不能写到新任务里。有副作用的调用先查提交记录。对可安全重试的操作使用同一逻辑编号、有限次数与退避。清理失败要进隔离队列。

**多轮的难点**　在同一轮里，两个只读查询可以并发，第二次编辑若依赖第一次写入就要按顺序。把每个工具结果送回发起它的会话，并给工具返回的词元标 0。[第一节脚本](/systems/1/#code)可以故意改错编号测试。

## 4. 把评分器拆成三个有边界的服务

- 单测池接收固定仓库版本、补丁与测试版本。保存退出原因、报告和依赖环境。运行异常与测试明确失败分开。用已知对解、错解和超时三种输入做冒烟测试。
- 奖励模型（Reward Model）可以放独立推理池，按模型版本、序列长度和词元预算动态组批。给批次设置最大等待时间，避免低流量时永远凑不齐。分别看排队和推理耗时。
- 用大模型当裁判（LLM-as-a-Judge）时，冻结提示、裁判版本和采样参数。随机交换左右答案，检查位置偏好，用人工标注子集校准。到达请求或词元配额时限流。若切换备用裁判，单列版本和结果，验证可比性后再决定能否混用。

假设裁判每秒最多处理 6,000 个词元，每份连输入输出平均 300 个词元。粗略上限 20 份/秒。如果每秒来 30 份，持续一分钟就可能多出 600 份。提高并发不一定提高裁判的词元预算。可选择背压、延迟判分或按预先约定搁置整组，保留未判原因。不要把服务故障自动变成训练里的错误答案。

## 5. 实验，评分超时和答错都得到 0，怎样分清？

先猜一个现象。给评分函数设了 100 毫秒超时，客户端却在 270 毫秒后才收到分数。只凭这个现象，能说配置失效了吗？

跟读 verl `c147f56` 里一条具体路径。先看 [`compute_score_batch`](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/reward_loop/reward_loop.py#L138-L155)，它为批里的每份数据创建异步任务，再等这一组任务返回。这里假设自定义评分函数配合可选的 `rate_limited` 管理器。换用其他评分器时要核对相应实现。

再看 [`run_single` 里三处等待的位置](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/reward_loop/reward_manager/limited.py#L418-L436)。把下面一条教学时间线的每一行和代码配对。

| 起止时间（毫秒） | 在等什么 | 计入这次 `wait_for` 吗 |
| --- | --- | --- |
| 0 到 60 | 每分钟请求额度 RPM | 否 |
| 60 到 150 | 每分钟词元额度 TPM | 否 |
| 150 到 190 | 并发空位，代码里的信号量 | 否 |
| 190 到 270 | 调用评分函数，等待结果 | 是 |

这里忽略其他开销。评分函数只花了 80 毫秒，前面已经等了 190 毫秒。若业务要求 200 毫秒内出结果，在第 190 毫秒拿到空位时只剩 10 毫秒。要给整条请求记录统一截止时间，拿到执行位后根据剩余时间决定是否还值得派发。

还有一处容易漏看。读[超时和异常分支](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/reward_loop/reward_manager/limited.py#L438-L467)，两条路径都可以返回 `reward_score=0.0`，同时在 `reward_extra_info` 留下 `timeout` 或 `error`。下面是按这个返回结构写的**模拟回执**。用 Python 标准库就能检查，未调用任何外部服务。

```python
receipts = [
    ("A", 1.0, {"acc": 1.0}),
    ("B", 0.0, {"acc": 0.0}),
    ("C", 0.0, {"acc": 0.0, "timeout": True}),
    ("D", 0.0, {"acc": 0.0, "error": "unavailable"}),
]
# 派发前就记好应交名单。每份只接受一个确定的最终分数。
scores = {key: set() for key in "ABCD"}
for key, score, info in receipts:
    if key not in scores:
        raise ValueError("发现其他组的回执，先核对编号")
    if info.get("timeout") or "error" in info:
        continue
    scores[key].add(score)  # 相同的分数重发，集合里仍只有一个

judged, pending = {}, []
for key, values in scores.items():
    if len(values) == 1:
        judged[key] = next(iter(values))
    else:  # 没收到有效分数，或同一卷有两个不同分数
        pending.append(key)

print("已判", judged)
print("待核查", pending)
print("覆盖率", len(judged) / len(scores))
```

```text
已判 {'A': 1.0, 'B': 0.0}
待核查 ['C', 'D']
覆盖率 0.5
```

只看四个分数会得到 25% 的通过率。已判两份中通过率是 50%，全组还不能定论。保留 B 的真零分，单独核查 C、D。若[组批规则](/systems/2/#code)要求四份齐备，先暂缓这组。可把 C 的状态改成明确失败 `{"acc": 0.0}` 再跑，覆盖率应升到 75%，此时只有 D 待核查。

**改一行，试试分母是否可靠。** 回到最初四条，在循环前加上 `receipts.append(receipts[0])`，让 A 的成功通知再来一次。已判仍是 A、B，覆盖率仍是 2 ÷ 4 ＝ 50%。若把五条回执当成五份卷，就会误算成 40%。再试试删除 D 的回执，看看待查名单里有没有 D。

这里约定同一份原卷使用同一版评分规则，每条有效回执都已核实来源。超时后补回有效结果可以采纳。若同一份卷既报 1 又报 0，就得保留两条证据，核查评分器、原卷和测试版本。真实系统允许改判时，另按授权的修订记录选定最终结果。

**扩容时再问一句**　四个评分进程各设 600 RPM，能保证整套服务每分钟只发 600 个请求吗？看[限流器初始化](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/reward_loop/reward_manager/limited.py#L274-L321)。同一进程里的实例共用限制，不同进程未必共用。若四个进程各自用足额度，长期合计可以接近每分钟 2,400 次。若上游给整个账号的额度只有 600，要拆分配额或集中调度，并核对服务端实际统计。

## 6. 回执排障 · 两批消息能还原几份答卷？

把[判定覆盖率](/journey/6/)和[中断重试](/systems/6/)合起来用。第一批先找出缺失和冲突，第二批再判断哪些卷还需要核查。两步都通过，修炼手记会单独记录这次排障。

<ReceiptChallenge />

### 在电脑上给自己的算法出难题

<a href={useBaseUrl('/labs/receipts.py')} download="receipts.py">下载 receipts.py</a>，在文件所在目录打开终端。只用 Python 3.10 及以上的标准库，Windows 可以把 `python3` 换成 `py`。

```bash
python3 receipts.py
python3 receipts.py --check
```

第一行用四份卷做七次对照，每次先猜覆盖率再核对。第二行自动检查打乱顺序和整批重送后，结果能否保持不变。脚本把报错和超时简写成 `None`，把“完全没回信”和“回了信但没分数”分开列出。

**独立验收**　让 A 重送一次，同时让 D 没有回信。按回执行数和按名单算出的百分比恰好相同。你能指出两种算法哪里不同，并写一个让它们给出不同结果的测试吗？试着改写 `summarize` 后再运行 `--check`。

## 7. 验收一条请求

选一条慢轨迹，把每轮的派发、工具开始、退场、判分和训练消费时间排好。对照正常、超时、迟到回执、重复提交四种注入。通过条件是每份逻辑结果至多计入一次、未知分数不混入已判组、超时后资源回到基线、任务之间无残留。

继续看 [Kubernetes 生命周期](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)、[Docker 安全说明](https://docs.docker.com/engine/security/)、[gVisor 安全模型](https://gvisor.dev/docs/architecture_guide/security/)、[Firecracker 设计](https://github.com/firecracker-microvm/firecracker/blob/main/docs/design.md)、[Ray 背压](https://docs.ray.io/en/latest/ray-core/patterns/limit-pending-tasks.html)、[verl Reward Loop](https://verl.readthedocs.io/en/latest/advance/reward_loop.html) 与 [裁判偏好研究](https://arxiv.org/abs/2306.05685)。去[多卡综合实验](./capstone.md)接入一个输入范围受限的算术工具。
