---
title: 一行加法在 GPU 上怎样执行？
sidebar_label: 01 · GPU 与 Roofline
description: 追踪两次读和一次写，估算 GPU 带宽上限，读懂 Triton 向量加法的边界条件。
---

import Term from '@site/src/components/Term';

import InfraLab from '@site/src/components/InfraLab';

[工程进阶](/infra/)　·　第一篇　·　浏览器可做，算子验证需 GPU

初次接触显存，可以先翻开[00 显存账本](./memory.mdx)，分清训练和推理的开销。第一次读数组下标？先到[工程预备课](/foundations/#memory)给五个数分块，再算一次带宽上限。

给两个各有一百万个元素的数组逐项相加。把计算速度翻倍，程序会快一倍吗？先把提货单写出来，再回答。

## 1. 谁在搬，谁在算

用 `y[i] = a[i] + b[i]` 为例，三组数组放在 <Term id="gpu">GPU</Term> 的<Term id="vram">显存</Term>里。一种高带宽显存叫 HBM。CPU 发起一次核函数（kernel）调用，告诉 GPU 该做哪种工作。接下来是三层分工。

- 一个线程计算一个或几个位置。CUDA 把线程分成块，在 NVIDIA GPU 上，一个线程块会被安排到一个流式多处理器（SM）上执行。
- SM 以 32 个线程组成的 Warp 为调度单位。相邻线程访问连续、对齐的地址时，硬件更容易把访问合并成少量事务。若同一 Warp 内的线程走到不同分支，部分线程可能要等待。
- 线程临时使用寄存器。同一个线程块可以把反复读的数据放进片上共享内存。共享内存和缓存使用快速的片上存储（SRAM），容量远小于显存。用太多寄存器或共享内存，会限制同时驻留的块数。

一份只读一次的向量，搬到共享内存再读可能白忙。矩阵乘法里的同一块数据会被多次使用，这时分块复用才可能划算。

## 2. 算一遍带宽账

假设输入、输出都是 FP32，每个数 4 字节，数据不在缓存中。不计对齐和额外开销，每个元素读两次、写一次，共 12 字节，只做 1 次浮点运算。**算术强度**是工作量除以从所考察存储层搬运的字节数，这里约为 0.083 FLOP/B。

一百万个元素需要 12 MB。带宽假设为 1,600 GB/s，理想搬运时间至少是 12,000,000 ÷ 1,600,000,000,000 = 7.5 微秒。小任务还可能主要在等启动。一个上限无法替代实测。

```text
可达算力上限 = min(对应精度的计算峰值, 算术强度 × 带宽)
分界强度 = 峰值算力 ÷ 带宽
```

这就是一个简化的 Roofline 模型。下面换成一批能反复利用数据的计算，假设对应指令的峰值为 320 TFLOP/s。先把强度从 64 调到 200，再到 300，观察何时继续复用也不再提高理论上限。

<InfraLab type="roof" />

默认条件下分界点是 200 FLOP/B。强度为 64 时，64 FLOP/B × 1,600 GB/s ＝ 102,400 GFLOP/s。每 1,000 个十亿是一个万亿，除以 1,000 得到 102.4 TFLOP/s，受带宽限制（memory-bound）。强度为 300 时理论上先碰到计算峰值（compute-bound）。若实际点离两条上界都很远，查并发不足、访存模式、指令类型和启动间隙。不要拿矩阵 Tensor Core 的峰值给普通逐元素加法算利用率。

## 3. 把索引写成程序

CUDA 中常用 `blockIdx.x * blockDim.x + threadIdx.x` 定位单个元素，再用 `if (i < n)` 防止越界。Triton 用一段下标表达同一块工作。这个例子可在有兼容 NVIDIA GPU、PyTorch、Triton 的环境里存成 `add.py` 运行。

```python
import torch
import triton
import triton.language as tl

@triton.jit
def add(a, b, y, n, B: tl.constexpr):
    offsets = tl.program_id(0) * B + tl.arange(0, B)
    valid = offsets < n
    x = tl.load(a + offsets, mask=valid, other=0.0)
    z = tl.load(b + offsets, mask=valid, other=0.0)
    tl.store(y + offsets, x + z, mask=valid)

for n in (1, 255, 256, 257, 1000003):
    a = torch.randn(n, device="cuda")
    b = torch.randn_like(a)
    y = torch.empty_like(a)
    add[(triton.cdiv(n, 256),)](a, b, y, n, B=256)
    torch.testing.assert_close(y, a + b)
    print(n, "ok")
```

先在纸上跑 `n=257`。第二个程序块生成下标 256 到 511，只有第一个位置有效。预期五个长度都输出 ok。Triton 的 B 是每个程序处理的元素数，不能由此推断物理线程数。做性能比较前先预热排除编译时间，并用 CUDA Events 或同步后的计时。

## 4. 换成大模型的三个优化

| 操作 | 省下什么 | 怎样检查代价 |
| --- | --- | --- |
| 合并加法和激活函数 | 若中间结果原本写回再读，融合可以少一次写和一次读 | 查 HBM 字节数、寄存器压力和算子耗时 |
| FlashAttention | 按块计算注意力，在线维护归一化统计，避免在显存中物化整张长度平方的分数矩阵 | 固定序列长度、精度和掩码，比较峰值显存、时间与输出误差 |
| 降低精度 | 10 亿个元素只算本体时，FP32、BF16、FP8 分别约 4、2、1 GB | 把缩放因子、高精度累加、主权重和格式转换也计入，比较溢出率、吞吐与验证分数 |

混合精度让不同计算使用不同格式。量化还要定义如何把数映射到有限的表示范围。FP8 常需要按张量或分块缩放。模型权重减半不保证显存总量减半，推理端和训练端用不同精度还要[复核动作概率](./mismatch.md)。

**验收题**　若只有加法后的中间数组改为融合，省去每个元素 4 字节写和 4 字节读，一百万个元素理论上少搬 8 MB。用实测字节数判断缓存是否已经抵消了部分收益。

继续读 [CUDA 编程指南](https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html)、[Nsight Compute Roofline](https://docs.nvidia.com/nsight-compute/ProfilingGuide/index.html)、[Triton 向量加法](https://triton-lang.org/main/getting-started/tutorials/01-vector-add.html) 和 [FlashAttention 论文](https://arxiv.org/abs/2205.14135)。
