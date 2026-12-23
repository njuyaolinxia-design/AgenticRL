---
id: intro
title: Uni-Agent 入门 · 先用标准答案检查评分器
description: 用一道加法题和四条记录学会读懂 Uni-Agent 的评分结果，再用一条 SWE-bench 标准补丁检查真实沙箱。
sidebar_label: Uni-Agent 入门
---

# <span className="guide-title">Uni-Agent 入门</span> <span className="guide-title">先用标准答案检查评分器</span>

假设你让 AI 修一个加法程序。它确实修好了，评分系统却给了 0 分。你会先换个更强的模型，还是拿一份已知正确的答案，试试评分系统能不能给出 1 分？

这节课就做第二件事。**只要能看懂下面四条记录，就能完成第一遍学习。** 不用安装软件、开通云账号或准备显卡。最后有一个可选的真实沙箱练习。

## 1. 先看 AI 怎样修一道题

程序里有个叫 `add` 的函数，本该做加法，程序员却写成了减法。我们把修改前后放在一起看。行首的减号表示删掉这一行，加号表示换上新的一行。

```diff
 def add(a, b):
-    return a - b
+    return a + b
```

这份修改清单叫**补丁**。如果让 AI 自己修，它可能先打开文件，试算 `add(2, 3)`，看到结果是 `-1`，再改代码、重跑测试，直到得到 `5`。能根据上一步的结果决定下一步做什么、还能使用工具的程序，在这里叫 **Agent（智能体）**。

Uni-Agent 负责把这次修复任务组织起来。可以用四个问题读懂它的[任务设计](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/README.md)。

<div className="guide-terms">

| 问题 | 框架术语 | 加法题示例 |
| --- | --- | --- |
| 做什么，怎么算成功？ | Task 任务 | 修好加法，按测试结果给分 |
| 谁决定下一步？ | Agent 智能体 | 根据报错决定改哪一行 |
| 靠什么动手？ | Tool 工具 | 读写文件、运行测试 |
| 在哪里动手？ | Sandbox 沙箱 | 在隔离环境里改代码、跑测试 |

</div>

**那 [verl](../verl/intro.md) 在哪里？** 做一次评测，拿到结果就可以停下。做强化学习时，还要让模型从多次尝试中学习。Uni-Agent 可以记录模型做了哪些尝试、看到了哪些反馈，再把这些过程和分数交给 verl 这样的训练后端，用来更新模型。这里的分数就是**奖励**。在本课的修复任务中，判定解决得 1 分，未解决得 0 分。评分一旦有偏差，给训练的反馈也可能跟着出错。

## 2. 暂时拿走模型，单独检查评分过程

我们已经知道正确的修法。把上面的补丁直接交给系统，看看它能否通过测试。这就是本课所说的 **Oracle 验证**。Oracle 在这里指数据集提供的参考解法，也叫标准补丁。

| 普通评测 | Oracle 验证 |
| --- | --- |
| 在沙箱里准备有问题的代码 | 在沙箱里准备同一份代码 |
| Agent 自己查找并修改代码 | 直接应用标准补丁，跳过模型作答 |
| 运行测试，读出结果 | 运行相同的测试，读出结果 |

真实示例使用 **SWE-bench Verified**，它收集了软件项目里的修复任务。这里用加法题缩小了问题。真实任务可能还要检查原先正常的功能有没有被改坏。

如果标准补丁都没通过，就有理由先检查题目、补丁、环境和评分器。即使标准补丁通过，这也只说明这一份参考答案被判对了。要检查评分器会不会放过错误答案，还可以再交一次故意写错的补丁。

### 让错答案也来考考评分器

先固定环境和判分规则，给同一份程序准备两个版本。一个正确，另一个保留减法。每一列都在干净的环境中独立运行。假如只有第一条测试，会发生什么？

| 测试输入 | 期望值 | 正确版本 a + b | 错误版本 a − b |
| --- | --- | --- | --- |
| (2, 0) | 2 | 2，通过 | 2，也通过 |
| (2, 3) | 5 | 5，通过 | −1，失败 |

<details>
<summary>两份程序最初都拿了满分，应该修改哪一环？</summary>

先补第二条能区分加减法的测试。标准解通过，是一次**正对照**。已知错误的版本被拦住，是一次**负对照**。两项结果都符合预期，也只验证了这两个具体例子。换一种错误，还得设计相应的测试。

如果连测试输出都没拿到，先保留原始日志与缺失原因。接下来读表时，试着区分「有输出且答案错了」和「没有足够证据判断」。回到[系统实战第二节](/systems/2/)看看它们怎样影响同组的其他答案。

</details>

## 3. 动手算一次，四条记录里有几条成功？

下面是四次独立尝试的**教学示例**。先看记录，自己数一遍。程序正常返回结果记作 `completed`，执行抛出异常并被捕获记作 `error`。被判定为解题成功的次数另记作 `solved`。

| 尝试 | 发生了什么 | 任务状态 | 是否判对 |
| --- | --- | --- | --- |
| A | 正确补丁通过了测试 | `completed` | 是 |
| B | 故意保留减法，测试发现结果为 -1 | `completed` | 否 |
| C | 提交了正确补丁，评分器读不到可解析的测试输出，返回未解决 | `completed` | 否 |
| D | 沙箱启动失败，异常被运行脚本捕获 | `error` | 否 |

试着填出 `total`、`completed`、`error`、`solved` 四个数。再猜猜，哪两条记录最值得先看日志？

<details>
<summary>展开核对答案</summary>

共 4 次，3 次返回结果，1 次报错，只有 A 被判对。脚本按全部尝试计算解题率，所以这里是 1 ÷ 4，即 25%。

- `completed + error = total`。A、B、C 都计入完成次数。
- `solved` 已经包含在 `completed` 里。如果把它再加一次，就会重复计数。
- 先看 C 和 D。C 需要查测试输出为什么没被识别，D 要查沙箱为什么没有启动。B 正好说明这次故意交错的答案被识别出来了。

</details>

### 在普通电脑上试着改一条记录

如果你刚学完 verl 那一课，可以把下面整段复制到 macOS、Linux 或 WSL 终端。只需要 Python 3。每行的第一项是任务状态，第二项是是否判对。这里用四条模拟记录练习统计，不会访问云服务。

```bash
python3 - <<'PY'
records = [
    ("completed", True),   # A
    ("completed", False),  # B
    ("completed", False),  # C
    ("error", False),      # D
]
total = len(records)
completed = sum(status == "completed" for status, ok in records)
solved = sum(ok for status, ok in records)
print("完成", completed, "报错", total - completed, "判对", solved)
print("解题率", f"{solved / total:.0%}")
PY
```

第一次应该看到 `完成 3 报错 1 判对 1` 和 `解题率 25%`。假设你修好了 C 的输出解析，正确补丁终于被识别。把标着 `# C` 的那一行从 `False` 改成 `True`，重新运行。**完成次数仍然是 3，解题率却从 25% 变成了 50%。** 这个变化完全来自评分过程。

**C 是最容易误判的一条。** 在本课所用版本里，[评分器](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/tasks/swe_bench/reward.py#L144-L159) 遇到解析不到测试输出的情况，可以返回“未解决”。[运行脚本](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/examples/inference/parallel_run_oracle.py#L39-L62) 收到了返回值，仍会把这条记为 `completed`。仅看 `error` 会漏掉这类问题。

import TryIt from "@site/src/components/TryIt";

<TryIt kind="uni" />

### 再读一份真实的汇总

[Uni-Agent 官方记录](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/docs/source/quickstart/oracle-verification.md#review-the-results) 里有一组完整数据集的结果。

```text
solved      492   (98.4%)
completed   500
error         0
total       500
```

500 次都返回了结果，其中 492 次判对，留下 8 次需要排查。单凭这张汇总表，还不知道那 8 次究竟发生了什么。尤其要记住，**这轮没有让模型答题，所以 98.4% 是标准补丁的通过率，不能当作模型准确率。**

到这里，你已经能读懂一次验证的结果了。想先理解系统中断后怎么办，可以直接去做 [verl 恢复实验](../../labs/verl-reissue.md)。

### 不开云沙箱也能练一次排障

换一组记录。两份补丁都返回了结果，却都没有通过。只看前两行，能决定应该改补丁还是修判题程序吗？再往下，按 `log_id` 找证据。下面是刻意打乱顺序的教学日志，字段经过简化。

```text
id=X log_id=81 status=completed solved=false
id=Y log_id=37 status=completed solved=false

log_id=37 test=add(2,3) expected=5 actual=-1
log_id=81 test=add(2,3) expected=5 actual=5
log_id=37 tests=2 failed=1 parsed=true
log_id=81 tests=2 failed=0 parsed=false
```

先在纸上列出 X 和 Y 各自的编号、测试结果和解析状态。只允许重跑一项，你会先重跑哪一步？还需要保留哪些材料？

<details>
<summary>核对证据和下一步</summary>

- X 对应 81。两项测试都没有报告失败，解析却失败了。保留原补丁、测试版本和原始输出，先让解析器重读这份输出。修复后用一份已知失败的输出作反例，确认它仍然能识别失败。
- Y 对应 37。返回值与预期不符，解析成功。先检查补丁，单纯重跑解析器解决不了算错的问题。
- 两条汇总都写着未通过。只凭汇总无法判定具体原因。即使修好解析器，现有两项测试也无法保证补丁对所有输入都正确。

</details>

下一步试试[回执排障](/docs/advanced/sandbox/#receipts)，从八份答卷中查出重送和失联。

## 4. 可选实操 · 在真实沙箱里只验一道题

:::caution[这一段会使用云服务]

这一段按 Uni-Agent 提交 `e7e5ddf` 的源码和官方指南整理。本站已核对命令参数和统计逻辑，尚未在 Modal 上运行这次验证。无需模型 API 密钥，但需要自己的 Modal 账号和沙箱权限。运行云沙箱可能产生费用，先看 [Modal 的计费说明](https://modal.com/pricing)。仅想学习原理的读者可以跳过。

:::

### 准备一个独立环境

以下命令按 [Uni-Agent 的 uv 环境指南](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/docs/source/quickstart/uv.md) 选用 Linux x86_64、Bash 和 Python 3.12。准备好 Git 和 [uv](https://docs.astral.sh/uv/getting-started/installation/) 这个 Python 环境管理工具。需要联网下载依赖和 Hugging Face 上的数据。这里用 CPU 环境，安装包较多。

在一个新的工作目录打开终端。下面把源码放进单独的文件夹，并取出 Uni-Agent 指定的配套版本。后面的命令都在同一个终端、同一个 `uni-agent-lesson` 目录执行。

```bash
git clone https://github.com/verl-project/uni-agent.git uni-agent-lesson
cd uni-agent-lesson
git checkout --detach e7e5ddf276a1df761e62083d4686581669c9e12a
git submodule update --init --recursive
uv sync --locked --all-packages --python 3.12 \
  --extra cpu --extra swebench --extra modal
source .venv/bin/activate
python -c "import uni_agent, ray, datasets, swebench, modal" && echo OK
```

看到 `OK` 再继续。Ray 负责分配任务，这次只让它启动一个工作进程。这里的 `OK` 只表示 Python 能加载这些软件包。

### 留下一道题

```bash
DATA_DIR="$(mktemp -d "$HOME/uni-agent-oracle.XXXXXX")"
echo "$DATA_DIR"
python -m uni_agent.tasks.swe_bench.preprocess \
  --local-save-dir "$DATA_DIR" --max-instances 1
```

`DATA_DIR` 是本次练习的专用目录，请记下打印出的路径。看到 `Wrote 1 instances`，说明已经把一条任务写进 `swe_bench_verified.parquet` 数据文件。[预处理脚本](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/tasks/swe_bench/preprocess.py#L57-L67) 先加载数据集再选第一条，所以首次下载的数据可能多于一题。

### 验证沙箱身份，运行一次

如果还没有配置 Modal，按 [Modal 令牌指南](https://modal.com/docs/cli/latest/token) 在自己的终端执行 `modal token new`，根据浏览器提示授权。已有可用凭证可跳过。令牌只留在自己的环境里，不要贴进代码、截图或公开日志。

[官方任务配置](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/examples/quickstart/oracle/task_config_oracle.yaml#L1-L5) 选用了 Modal。下面显式指定它，避免沿用终端里其他练习遗留的沙箱设置。请勿为了跳过授权改用 `local`，它会直接在宿主机上执行任务。

```bash
SANDBOX_PROVIDER=modal python examples/inference/parallel_run_oracle.py \
  --data-path "$DATA_DIR/swe_bench_verified.parquet" \
  --task-config examples/quickstart/oracle/task_config_oracle.yaml \
  --num-workers 1 --concurrency 1 --limit 1 \
  --log-dir "$DATA_DIR/logs" \
  --result-path "$DATA_DIR/result.json"
```

三个 `1` 依次表示一个工作进程、最多同时跑一题、总共只验一题。它们限制任务规模，无法限定金额。

### 查看结果

如果这一题成功，终端摘要应当类似下面这样。这里展示的是预期格式。

```text
solved        1   (100.0%)
completed     1
error         0
total         1
```

查看这一题的详细记录。

```bash
python -m json.tool "$DATA_DIR/result.json"
```

找到 `results` 里的 `instance_id`（题号）和 `log_id`（这一次尝试的编号）。在刚才记下的目录中，按 `logs/对应的 log_id/task.log` 找到日志。

| 观察到的现象 | 下一步 |
| --- | --- |
| 没有生成 `result.json` | 先看终端的报错，检查运行目录、数据文件和任务配置。此时还没有成绩可分析 |
| `status` 为 `error` | 先看该条记录的 `error` 字段，定位认证、沙箱启动或执行阶段的异常 |
| `status` 为 `completed`、`solved` 为 `false` | 在日志中找补丁应用、测试退出码和 `no parseable test output` 等线索 |
| `solved` 为 `true` | 记录题号和版本。只验证过这一题，扩大规模前还要检查更多样本 |

## 5. 你能给同事讲清这件事吗？

假设同事说：“标准答案都测完了，执行报错是零。接下来让模型做题，零分就一定是它写错了。”你会怎样回答？

<details>
<summary>对照一种回答</summary>

先问标准答案有多少被判对，再看未通过的具体日志。连正确补丁也可能因为测试结果无法解析而拿到零分。等确认题目和评分过程可信，再让 Agent 自己做题，这时候的结果才适合用来分析模型表现。

</details>

想从源码里亲眼确认两种模式的区别，可以看 [任务执行的两条分支](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/uni_agent/tasks/swe_bench/task.py#L43-L64)。找到 `run_oracle_solution`，沿着它读到 `compute_reward`，你就找到了“答案由谁写”和“答案由谁判”的分界。
