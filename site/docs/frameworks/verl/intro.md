---
id: intro
title: "第一次用 verl，给三份数学答案打分"
sidebar_label: "verl 入门"
description: "用一道小学数学题看懂强化学习。普通电脑就能运行 verl 的评分函数、读懂训练日志，再验证服务重启后要补做几份答案。"
---

一支笔 3 元，两支笔再加一块 1 元的橡皮，一共多少钱？

假设模型写下「答案是 7」，你给它满分。换成 verl 里的一段评分程序，**这份答案会得 0 分**。这节课你会亲手跑一次，找出分歧在哪里。再往前走一步，假如模型已经交了两份卷子，收卷的电脑突然重启，还需要它重做几份？

:::tip 先准备什么
看懂例子只需要会算这道题。动手部分需要能访问 GitHub 的电脑、Git 和 Python 3.10 或更高版本。无需显卡、模型、云服务账号或付费 API。命令按 macOS 和 Linux 的终端编写，Windows 可在 WSL 的 Linux 终端里跟做。
:::

已经会读评分结果，想动手改代码？[竹隐林的源码任务](/missions/verl/)从一组四份答案出发，检查同一组分数为什么会算出两个不同的优势。

学完本课，可以进入 [verl 综合实战](/projects/verl/)，亲手查一次回信丢失，再训练一个能从第 3 步恢复的小策略。

## 1. 先把一轮训练想成一次练习

想象你在辅导一个学生。你出题，学生独立作答，然后你批卷。接下来最关键的一步，是让他从这次反馈里学到东西，下次遇到类似的题能答得更好。

**强化学习**（RL）让模型反复尝试，根据反馈调整它今后的选择。**verl** 是组织这套训练流程的软件框架。你可以接入不同的模型，换一套题，或者改变批卷规则。

<div className="guide-terms">

| 这道题的步骤 | 代码术语 | 对模型的作用 |
| --- | --- | --- |
| 给出文具价格和问题 | prompt 提示词 | 说明题目和作答要求 |
| 让模型试答一次 | rollout 采样 | 生成解题过程和答案 |
| 检查答案并打分 | reward 奖励 | 反馈这次答得怎样 |
| 根据得分调整模型参数 | update 更新 | 改变下次给出各类答案的概率 |

</div>

平常跟模型聊天，看到回复就可以结束了。这里还要打分、更新参数。只收到分数，模型参数还没有改变。

如果允许模型打开计算器、读回结果、再决定下一步怎么做，这个能连续行动的程序就有了 **Agent（智能体）** 的特征。把它一路做过的动作、看到的结果和最后的回答按顺序记下来，就得到一条**轨迹**。先用简单的数学题，可以暂时把工具和环境放到一边。

import TryIt from "@site/src/components/TryIt";

<TryIt kind="verl" />

## 2. 在你的电脑上准备实验

### 打开终端，检查两个工具

macOS 上按 `⌘ + 空格`，搜索「终端」并打开。Linux 上打开 Terminal。下面每行是一条命令，复制一行、按回车、等它执行完。命令左边电脑自动显示的用户名和目录不用输入。

```bash
git --version
python3 --version
```

第一行应该显示 `git version` 和版本号，第二行应该显示类似 `Python 3.12.0` 的内容。Git 用来下载代码，Python 用来执行它。若提示命令不存在，先安装 [Git](https://git-scm.com/downloads) 或 [Python](https://www.python.org/downloads/)，重新打开终端再检查。

### 下载本站的实验和对应版本的框架

第一次做实验，选一个想存放代码的目录，在终端运行下面两行。`git clone` 会创建一个叫 `ai-infra-wendao` 的文件夹，`cd` 表示进入这个文件夹。

```bash
git clone https://github.com/njuyaolinxia-design/ai-infra-wendao.git
cd ai-infra-wendao
```

以前下载过本站仓库？进入原来的目录（可能仍叫 `AgenticRL`），更新至最新版本。在仓库根目录输入 `ls labs`，确认其中有 `fetch_sources.py` 和 `compare_verl_recovery.py`。

接着运行下面一行。它只下载这节课需要的代码，不会下载训练模型。

```bash
python3 labs/fetch_sources.py
```

看到下面三行，说明你已拿到匹配的源码。后面的字母和数字是版本编号的开头。为什么有两份 verl？一份是 Uni-Agent 项目选用的版本，另一份是我们调研时的 verl 主线版本。稍后会用它们做对照。

```text
已核对 frameworks/uni-agent  e7e5ddf276a1
已核对 frameworks/uni-agent/verl  769b3e600203
已核对 frameworks/verl  c147f560992e
```

## 3. 亲手给三份答案打分

文具题的标准答案是 `3 × 2 + 1 = 7`。假设我们要求学生把最终数字写在四个井号和一个空格后面，像这样写 `#### 7`。先猜一猜，如果答对却漏写井号，机器能认出来吗？

**把下面整个代码块一次复制到刚才的终端**，包括第一行和最后一行 `PY`，按回车执行。第一行让终端把接下来的代码交给 Python，最后一行告诉它输入结束了。

```bash
python3 -B - <<'PY'
from runpy import run_path
score = run_path("frameworks/verl/verl/experimental/reward_loop/reward_score/gsm8k.py")["compute_score"]
for answer in ["#### 7", "#### 9", "答案是 7"]:
    print(answer, "得分", score(answer, "7"))
PY
```

这里直接调用了 verl 的 [GSM8K 评分函数](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/reward_loop/reward_score/gsm8k.py#L20-L72)。GSM8K 是一套小学数学应用题。我们手写三份答案代替模型输出，专门检查评分这一步。

你应该看到以下结果。

```text
#### 7 得分 1.0
#### 9 得分 0.0
答案是 7 得分 0
```

- 第一份格式正确，数字也对，得 1 分。
- 第二份格式正确，程序读到了 9，和标准答案 7 不同。
- 第三份算对了，缺少约定的 `#### ` 前缀，默认的严格评分规则没提取到答案。

后两份的 `0.0` 和 `0` 在数值上相等。**仅凭零分，无法判断学生是算错了，还是没按要求填答题卡。** 这也解释了为什么 [官方数据准备脚本](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/examples/data_preprocess/gsm8k.py#L48-L77) 要把格式要求写进题目。

试着把第三份答案改为 `"答案是 #### 7"`，再运行一次。只改了格式，分数应该变为 1。检查一套新训练任务时，也可以先拿几份你知道对错的答案试试评分器。

## 4. 看懂一行真正的训练日志

看完单题批卷，再看看一批题怎样用于训练。下面选取了 [verl 官方 PPO 教程的示例日志](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/docs/start/quickstart.rst#L129-L134) 中的五个字段，分行排版方便阅读。刚才的评分程序只会打印三份分数。

```text
step:0
timing/gen:21.470
critic/score/mean:0.004
timing/adv:0.109
timing/update_actor:20.314
```

PPO 是一种利用反馈更新模型的方法。可以先把它理解成「让表现好于预期的选择更有机会出现，同时约束每次调整的幅度」。日志里的 `step:0` 表示编号为 0 的训练步，一步里通常有很多道题。

| 想知道什么 | 看哪个字段 | 这个例子怎么读 |
| --- | --- | --- |
| 模型花了多久生成回答？ | `timing/gen` | 这一步生成耗时约 21.47 秒 |
| 这批作答得了多少分？ | `critic/score/mean` | 这批的平均分约为 0.004 |
| 怎样把得分变成学习信号？ | `timing/adv` | 估计「比预期好多少」的计算耗时约 0.109 秒，这个差异称为优势 |
| 负责作答的模型什么时候学习？ | `timing/update_actor` | 更新作答模型的参数用了约 20.31 秒 |

**自己读一次。** 如果生成时间从 21 秒降到 10 秒，能说明模型算得更准了吗？只能看出生成变快了。想判断模型有没有进步，可以给更新前后的模型做同一套没参加训练的测试题，再比较得分。官方示例会定期记录 `val/test_score/openai/gsm8k`，这里的 `val` 指验证。

### 生成快了一倍，训练也能快一倍吗？

先做一次纸上估算。假设只看上面三项耗时，它们依次执行，处理的样本数相同，只有生成时间减半。先想一想，哪一项会变成最慢的一项？

<details>
<summary>展开核对每步计算</summary>

| 三项耗时（秒） | 生成 | 计算优势 | 更新作答模型 | 小计 |
| --- | ---: | ---: | ---: | ---: |
| 原来 | 21.470 | 0.109 | 20.314 | 41.893 |
| 假设生成时间减半 | 10.735 | 0.109 | 20.314 | 31.158 |

三项合计的处理速度约变为原来的 **41.893 ÷ 31.158 ≈ 1.34 倍**。现在更新模型花得最久。下一步先测它，继续优化生成的收益会越来越小。

真实训练还有通信、等待等开销，有些工作会同时进行。这里算的是三项串行小计，整轮加速比要用同样的工作量和整轮实测时间重新算。到[系统实战第四节](/systems/4/)再看工作重叠之后该怎么计时。

</details>

## 5. 模拟一次收卷中断

现在让同一道题独立作答四次，得到四份卷子。每次尝试称为一个**会话**，程序从 0 开始编号。下面是我们单独构造的故障场景。

| 会话 0 | 会话 1 | 会话 2 | 会话 3 |
| --- | --- | --- | --- |
| 已交卷 | 正在写 | 已交卷 | 正在写 |

这时，负责分派任务的程序突然重启。它能看到保存下来的作答记录，整组任务仍显示为 `running`，即进行中。**有字迹的卷子，是否一定已经交卷？**

在刚才的 `ai-infra-wendao` 目录下执行下面一行。

```bash
python3 -B labs/compare_verl_recovery.py
```

先只找输出中三处「重发」，然后看末尾有没有 `Ran 3 tests` 和 `OK`。这里的重发数是恢复程序要求重新生成的回答数量。

| 输出顺序 | 用了哪个版本 | 需要重做 | 怎么理解 |
| --- | --- | ---: | --- |
| 第一行对照 | Uni-Agent 选用的 verl `769b3e6` | 4 份 | 这版看到整组还在进行中，就重新分派整组 |
| 第二行对照 | verl `c147f56`，有交卷记录 | 2 份 | 能确认 0 和 2 已交卷，保留这两份，再补两份 |
| 第三行对照 | 同一版 verl，交卷记录丢失 | 4 份 | 虽然有作答记录，却无法确认哪份已经交卷 |

这里的「交卷记录」在代码里叫 `SESSION_FINISHED`。把第二行和第三行放在一起，你就能看出这个标记有什么用。它表明会话已经完成。哪怕交的是一份得零分的卷子，也可能完整地交上来了。

### 保留的是 0 和 2，为什么看到 2 和 3？

这次输出里有一行 `{'p_2_0': 0, 'p_3_0': 2}`。把它当成搬家后的两张标签。恢复程序先把已交卷的会话挪到后面，腾出前两个位置供补发使用。

| 恢复后的存放位置 | 教学脚本保留的原会话号 |
| --- | --- |
| `p_2_0` | 0 |
| `p_3_0` | 2 |

**先预测再验证**　换成保留原会话 1 和 3，左边的位置、右边的原编号和补发数量中，哪些会变？

```bash
python3 -B - <<'PYTEST'
from labs.compare_verl_recovery import MAIN, compare
print(compare(MAIN, (1, 3)))
PYTEST
```

<details>
<summary>核对这次移动</summary>

我得到 `(2, {'p_2_0': 1, 'p_3_0': 3}, 4)`。原编号变成了 1 和 3。仍保留两份，所以位置没变，仍补发两份。仅凭补发数量，推不出新请求会沿用哪个原编号。可对照 [整理已完成会话的代码](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L1258-L1269)。

</details>

如果你注意到程序还打印了「组版本 4」和「组版本 5」，这两个数字表示整组样本对应的训练步。实验设定这道题从第 4 步开始，第 5 步恢复。只要还保留了先前的回答，程序就沿用原来的第 4 步。整组重做才标为第 5 步。

:::note 这一步实际验证了什么
[对照脚本](https://github.com/njuyaolinxia-design/ai-infra-wendao/blob/f32f52e3e5b7f701d5d3eda79c39f6866b695c19/compare_verl_recovery.py) 运行两版 verl 的重发逻辑，用内存里的数据模拟已恢复的任务队列，并记录要发出的任务。实验没有启动模型或真的让服务器崩溃。结果能说明在给定记录下程序决定补发多少条，实际集群能否保存好记录、节省多少时间还需要另外测量。
:::

### 换个数字，检查自己是否真的懂了

把已交卷的会话改成 0、1、2。先写下你预测的两个数字，再把下面整个代码块粘贴到终端。两次都用 `c147f56`，第二次通过 `marked=False` 去掉完成标记。

```bash
python3 -B - <<'PY'
from labs.compare_verl_recovery import MAIN, compare
done = (0, 1, 2)
print("有完成标记，需要补发", compare(MAIN, done)[0], "条")
print("无完成标记，需要补发", compare(MAIN, done, marked=False)[0], "条")
PY
```

<details>
<summary>展开核对答案</summary>

有完成标记时补发 1 条。去掉标记后补发 4 条。关键在于重启后还能确认几份已交卷。你可以把 `done` 改成 `(0, 1, 2, 3)`，再看看所有会话都完成时会怎样。

想读源码，先找 [统计完成会话的条件](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L1217-L1233)，再看 [补发数量如何传给执行端](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L1251-L1256)。最后对照 [按整组重发的旧版实现](https://github.com/verl-project/verl/blob/769b3e600203af5257caad7b7cdb4588b75e4e2e/verl/trainer/ppo/v1/trainer_base.py#L993)。

</details>

## 6. 如果卡住了

| 你看到的提示 | 可以先做什么 |
| --- | --- |
| `destination path 'ai-infra-wendao' already exists` | 已有同名目录。确认它是本站仓库，再执行 `cd ai-infra-wendao`，跳过重复下载 |
| `can't open file` 或找不到 `compare_verl_recovery` | 输入 `pwd` 看当前目录，再用 `ls labs` 找到两个 Python 脚本。所有实验都在仓库根目录执行 |
| 找不到 `gsm8k.py` | 执行 `python3 labs/fetch_sources.py --check`。如果提示仓库缺失，联网后执行 `python3 labs/fetch_sources.py` |
| 粘贴后只出现 `>` 或 `heredoc>`，一直没打印结果 | 终端在等代码结束。另起一行输入 `PY`，前后不要有空格，按回车 |
| 提示源码版本不匹配或文件已变化 | 保留你修改过的代码，在另一个空目录重新下载本实验，避免把不同版本混用 |

## 7. 下一步学什么

先试着用自己的话解释这两件事。**算对了为什么可能得零分？已经写了答案为什么还要重做？** 前者要看评分器能否读到答案，后者要看恢复程序能否确认会话完成。遇到「模型表现很差」的报告时，你已经知道该查哪两类证据了。

- **继续学 Agent**　到 [Uni-Agent 入门](../uni-agent/intro.md)，把一道数学题换成修复软件问题，看看如何用一份已知正确的补丁检查评分流程。
- **深入学恢复**　到 [verl 重发实验](../../labs/verl-reissue.md)，继续追踪完成标记和组内会话。
- **想跑一次真实训练**　先读 [该版本的环境安装说明](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/docs/start/install.rst)，再按 [GSM8K 单卡 PPO 示例](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/docs/start/quickstart.rst#L16-L37) 准备数据、下载 Qwen2.5-0.5B-Instruct、启动训练。示例列出至少 24 GB 显存的 GPU，该版本的 uv 安装流程面向 Linux 和 Python 3.12。本站只实测了上面的本地评分与恢复对照，真实训练的配置和日志来自官方示例。
