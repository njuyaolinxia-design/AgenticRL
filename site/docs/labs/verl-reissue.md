---
title: 四份答卷交了两份，重启后还要重做几份？
sidebar_label: 实验 · 中断与恢复
description: 在浏览器中切换交卷状态，比较 verl 两个版本的补发行为。
---

import Recover from '@site/src/components/Recover';

假设老师把同一道题发了四次。0 号和 2 号已经点了交卷，其余两份还在写。负责收卷的程序此时中断。重启后，**四份答卷都能读到一些字，但整组任务仍然显示「进行中」。**

## 只改一个条件

先关闭「保留交卷记录」。再打开它，点任意一份答卷，改变这份卷子是否交过。留意下面的重做数量。

<Recover />

上方是按源码规则制作的网页演示。答卷上写了什么，代表已经存下来的**轨迹数据**。交卷记录则是程序另存的一条信息，叫**完成标记**。关掉开关后，卷子依然写过，程序却无法证明哪份已经交了。

## 两版代码的区别

先点「恢复初始状态」，对照下面的三次实验。程序重新发出一份作答请求，就叫**补发**一次。

| 版本和条件 | 保留几份 | 需要补发几份 |
| --- | ---: | ---: |
| Uni-Agent 选用的 verl 版本 `769b3e6` | 0 | 4 |
| verl 版本 `c147f56`，有 0、2 号的交卷记录 | 2 | 2 |
| 同一个 `c147f56`，移除交卷记录 | 0 | 4 |

[第一版代码](https://github.com/verl-project/verl/blob/769b3e600203af5257caad7b7cdb4588b75e4e2e/verl/trainer/ppo/v1/trainer_base.py#L993)把整道题当作恢复单位。只要还在进行中，就把整组重新发出去。[第二版代码](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L1205)能看懂每份答卷的完成标记。能确认交了几份，就从四份里减掉几份。

这里始终假设整组仍在进行中。如果系统已记录**整组完成**，这两版代码都不会通过这个入口补发。实际还需要成功保存、加载这些信息，并由执行端按补发数量执行。

## 在电脑上核对结果

网页演示不执行 Python。如果你想看看真实源码怎样做决定，先按 [verl 教程](../frameworks/verl/intro.md) 准备 Git 和 Python 3.10 或更新版本。在终端逐行执行，已有仓库的读者进入项目目录后从第三行开始。

```bash
git clone https://github.com/njuyaolinxia-design/ai-infra-wendao.git
cd ai-infra-wendao
python3 labs/fetch_sources.py
python3 -B labs/compare_verl_recovery.py
```

先找三行「重发」，数字应该依次为 **4、2、4**。末尾显示 `Ran 3 tests` 和 `OK` 说明三项检查通过。第一项覆盖四份卷子的 16 种交卷组合和再次恢复，另外两项检查缺失标记和整组完成。

[实验脚本](https://github.com/njuyaolinxia-design/ai-infra-wendao/blob/main/labs/compare_verl_recovery.py) 使用两个版本的真实恢复方法，在内存里模拟队列和分发器。它测的是程序要求补发多少次。真正的集群还要运行模型、读取磁盘和调用工具，不能从这里推算节省的时间。[查看完整验证范围](https://github.com/njuyaolinxia-design/ai-infra-wendao/blob/main/references/CHECKS.md)。

## 如果已经动过文件呢？

假如模型写了一行日志，写完的瞬间系统崩溃，没来得及标记完成。重试可能再写一行。怎样判断文件到底有没有改过？接着读 [技术博客《轨迹已经存下来了，为什么还要重跑？》](/blog/why-rollouts-repeat/)。
