---
title: 更新记录与验证范围
sidebar_label: 更新记录
description: 教程依据的上游版本、复现结果和实验边界。
---

## 2026 年 12 月 21 日 · 首期

- [从一道数学题开始](../start/intro.md)，用计算器理解一次行动、一次反馈和一次训练更新。
- [verl 入门](../frameworks/verl/intro.md) 使用提交 `c147f56`。本地执行了 GSM8K 评分函数。训练日志来自官方示例，未在本站运行完整 GPU 训练。
- [Uni-Agent 入门](../frameworks/uni-agent/intro.md) 使用提交 `e7e5ddf`。本地验证了练习中的统计和模拟数据。500 条标准补丁的汇总来自上游。云沙箱实操为可选步骤，本站未运行。
- [恢复实验](../labs/verl-reissue.md) 对比 `769b3e6` 和 `c147f56`。三项本地检查通过。网页演示以相同条件计算补发数量。
- 首篇博客 [《轨迹已经存下来了，为什么还要重跑？》](/blog/why-rollouts-repeat/) 讨论一次中断如何影响尚未确认完成的工具操作。

[源码版本清单](https://github.com/njuyaolinxia-design/AgenticRL/blob/main/frameworks.lock.json) · [实验记录](https://github.com/njuyaolinxia-design/AgenticRL/blob/main/CHECKS.md) · [反馈教程问题](https://github.com/njuyaolinxia-design/AgenticRL/issues)

如果某一步和你看到的不一样，请附上教程页面、命令、版本及去除隐私信息的错误提示。请不要粘贴令牌、密钥或完整的个人路径。
