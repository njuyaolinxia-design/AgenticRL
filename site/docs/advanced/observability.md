---
title: 一轮训练的时间花在了哪里？
sidebar_label: 09 · 性能剖析
description: 从一段有长尾的时间线出发，用 Ray Dashboard、Nsight Systems 与 PyTorch Profiler 交叉定位空等，手算有效吞吐与 MFU。
---

import Term from '@site/src/components/Term';

[工程进阶](/infra/)　·　第四篇　·　先读日志，采集实验需相应软硬件

有人说生成占了一轮训练的八成，应该给<Term id="inference">推理</Term>服务加卡。你打开[两步真实的 verl 示例日志](/systems/4/#code)，生成却只占所选六项计时小计的 31.7% 和 33.1%。这两条记录能决定你的集群该买什么吗？

**先确定计时边界。** 六项耗时可能漏掉了等待，也可能彼此重叠。同一个模型，换题目、回答长度、并发度或部署方式，占比也会变。性能剖析（Profiling）要找出哪一段工作让下一次有效更新迟迟不能完成。

## 1. 读一段 240 毫秒的时间线

下面是教学数据，用来练习对齐事件。假定四个请求都要完成才允许训练，除表内工作外没有其他并行任务，所有时间戳已对齐。横向的一行记录一段工作，纵向同时查看几个进程各在做什么。

| 同一步中的时间 | 生成和工具 | 训练端 |
| --- | --- | --- |
| 0～60 ms | A、B、C 交卷，D 发出测试请求 | 等整组 |
| 60～120 ms | D 在等沙箱，推理卡没有计算 | 仍在等 |
| 120～150 ms | D 拿到测试结果，继续生成 | 等 D |
| 150～210 ms | 本批已齐 | 更新参数 |
| 210～240 ms | 接收并装载新权重 | 发布并等确认 |

最后完成的 D 是这组的长尾。它比前三份晚了 90 ms，其中 60 ms 在等工具。若只看“从开始采样到收齐”这 150 ms，会把沙箱等待时间也算成生成计算。把前三份各提前 10 ms，整步仍要等到第 240 ms。

<details>
<summary>如果把工具等待从 60 ms 减到 30 ms，一秒能多训练多少词元？</summary>

假定没有新瓶颈，其他时间不变，每步有 96 个有效回答词元参加更新。原吞吐为 96 ÷ 0.240 = 400 个/秒。优化后 96 ÷ 0.210 ≈ 457.1 个/秒，提高约 14.3%。总时长减少 12.5%，两个百分数分母不同。若这段等待本来就被其他工作覆盖，实际收益会更小。

</details>

## 2. 第一遍看 Ray Dashboard，先找谁最晚交卷

把一次训练需要的证据记在一起。每个事件至少带上训练步、样本或调用编号、节点、进程号、开始与结束时间。写清模型版本和输入输出词元数。日志跨机器时先核对时钟，同一进程内测耗时可用单调计时器。只凭不同机器打印日志的先后顺序容易排错。

1. 在 [Ray Dashboard 的任务时间线](https://docs.ray.io/en/latest/ray-observability/getting-started.html#task-timeline)选择这次作业，导出 Task Timeline。找到相关节点和 Worker 行，再定位覆盖这一步的采样任务。不同版本的入口可能随界面调整。
2. 圈出最晚结束的任务。区分提交后未运行、等待输入、实际执行三个阶段。如果任务迟迟未启动，先看资源请求和可用资源。任务已经运行，也可能在等待远程结果。
3. 用请求编号去查 D 在沙箱中的入队、开始执行、结束和返回时刻。若 60 ms 中排队 50 ms、执行 10 ms，应先做一次增加测试槽位的对照。长驻 Actor 内部的每次工具调用未必在 Ray 时间线中单独显示，需要额外记录请求事件。

不要只看均值。按输入和输出长度分桶，分别看中位数及第 95 百分位（P95）。P95 表示约 95% 的观测不超过这个值。四个请求适合逐个核对，估计尾部延迟要收集更多批次并同时报告样本数。

## 3. 第二遍看 nsys，区分 GPU 忙和 GPU 等

Nsight Systems 的命令行工具叫 `nsys`。先用[多卡综合实验](./capstone.md)的采集方式得到报告。下面假设本地报告叫 `worker.nsys-rep`，在有对应版本工具的环境执行。命令只分析已有报告。

```bash
nsys stats --report cuda_gpu_kern_sum --report cuda_api_sum worker.nsys-rep
nsys stats --report cuda_gpu_trace worker.nsys-rep
```

`cuda_gpu_kern_sum` 按核函数汇总设备执行时间。`cuda_api_sum` 统计主机侧 CUDA 调用。`cuda_gpu_trace` 列出更细的设备事件。**汇总表里的时间百分比以对应事件累计耗时为分母**，多个流可同时执行，不能把它直接解读为整步墙钟占比。先在汇总表选候选热点，再用图形界面的时间线检验它是否挡住后续工作。[NVIDIA 报告字段](https://docs.nvidia.com/nsight-systems/AnalysisGuide/index.html)和[命令示例](https://docs.nvidia.com/nsight-systems/UserGuide/index.html)可用于核对版本。

放大同一训练步的 CPU 线程、CUDA API 和 GPU Stream 行。有 NVTX 阶段标记时先按标记选区间，再查标记内的具体事件。NVTX 是应用主动加到时间线上的名字。主机提交 CUDA 工作通常是异步的，主机函数返回时设备可能还在算。

| 现象 | 首先找什么证据 | 一次只改一个条件 |
| --- | --- | --- |
| 推理流在等 D，工具队伍很长 | 比较同一请求的排队和实际执行时间 | 固定生成参数，仅改变测试槽位 |
| 少数请求一直在解码，其他位置空着 | 比较长度分布、活跃请求数与缓存占用 | 对比长度分桶或连续组批，检查截断率 |
| 权重发布很慢，看到长 NCCL 活动 | 对齐各 rank 进入集合通信的时刻，查谁最后到、传了多少字节 | 固定张量大小，先排除慢进程晚到，再比较拓扑 |
| GPU 空档与主机线程忙碌同时出现 | 查 CPU 采样栈、序列化、分词和下一次提交 | 换成同尺寸已预处理输入复测 |

只看到某条流空白时，先排除采集没覆盖该进程、其他流仍在运行或采集窗口不完整。单个 rank 上长时间的集合通信可能是在等别的 rank，不能据此直接断定网络慢。

## 4. 第三遍看 PyTorch Profiler，把时间定位到代码

下面的小练习需要已安装 PyTorch。它只跑矩阵乘法，普通 CPU 也可练习读表，有可用 CUDA 时会额外采集 GPU 活动。保存为 `trace_matmul.py`，在可写目录中运行 `python3 trace_matmul.py`。已有的同名输出文件会被覆盖。

```python
import torch
from torch.profiler import profile, record_function, ProfilerActivity

gpu = torch.cuda.is_available()
activities = [ProfilerActivity.CPU]
if gpu:
    activities.append(ProfilerActivity.CUDA)
x = torch.randn(1024, 1024, device="cuda" if gpu else "cpu")
for _ in range(3):
    y = x @ x
if gpu:
    torch.cuda.synchronize()

with profile(activities=activities, record_shapes=True) as prof:
    with record_function("lesson/matmul"):
        y = x @ x
    if gpu:
        torch.cuda.synchronize()

print(prof.key_averages().table(sort_by="self_cpu_time_total", row_limit=8))
prof.export_chrome_trace("lesson-trace.json")
```

把 `lesson-trace.json` 放进兼容 Chrome Trace 的本地查看器，找到 `lesson/matmul`，展开看实际算子和设备活动。`Self CPU` 排除了嵌套调用，`CPU total` 包含子调用。CPU 表排第一的项不一定是最慢的 GPU 核函数。练习在边界等待设备完成，真实训练若每个算子后都强制同步，会改变本来要测的重叠。

**如何判断是不是 GIL？** 在启用全局解释器锁的 CPython 中，同一进程的多个线程执行纯 Python 字节码会互相等待。单核忙也可能来自本来就串行的任务。先查采样栈，再固定总工作量，对比单线程、多线程和多进程处理同一批纯 Python 工作，同时记录序列化开销。I/O 等待、释放锁的原生算子和自由线程构建要分别分析。参阅 [Python 线程说明](https://docs.python.org/3/library/threading.html#gil-and-performance-considerations)与 [PyTorch Profiler 教程](https://docs.pytorch.org/tutorials/recipes/recipes/profiler_recipe.html)。

## 5. 别把吞吐、设备忙碌和 MFU 混成一个数

**有效吞吐**可以定义为窗口内实际用于更新的有效回答词元数除以端到端墙钟秒数。约定同一份样本在同一批反复优化只计一次，排除填充、工具返回和拒收样本，另报重复训练次数与生成总量。比较不同实验时保持这套计数规则。

**模型算力利用率（MFU）**衡量约定阶段内，模型所需的浮点运算相对理论峰值占多少。沿用上表 60 ms 的更新段，假设两张相同的卡，每张在指定精度下的峰值是每秒 100 万亿次浮点运算，模型计算量合计 3.6 万亿次。

```text
更新阶段的 MFU = 3.6 ÷ (2 × 100 × 0.060) = 30%
```

若仅缩短沙箱等待，更新阶段的 MFU 可以保持 30%，整个系统的有效吞吐却变快了。上式的计算量来自模型结构估计。对照 verl 固定版本的 [Qwen2 计算量估算](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/utils/profiler/flops_counter.py#L99-L131)，它同时考虑稠密部分和序列长度平方项。再读 [Worker 中的 MFU](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/workers/engine_workers.py#L278-L285)，核对进程数和纯前向阶段的处理。比较前必须统一模型、精度、峰值口径和计时范围。

**验收**　提交一份优化前后的记录。固定同一批任务、输出预算和卡数，排除预热，记录稳定窗口与重复次数。用短时间采集定位问题，再关闭分析器复测端到端吞吐、P95、质量、显存与成本。如果只是因为超时丢掉了慢样本才变快，单列拒收率并重新核对质量。继续到[故障恢复](./recovery.md)，检查中断之后还算不算同一批任务。
