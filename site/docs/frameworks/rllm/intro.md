---
id: intro
title: "rLLM · 一张成绩单上，50% 和 100% 为什么都对？"
sidebar_label: "rLLM 入门"
description: "在普通电脑运行 rLLM 原版评估汇总代码，区分每次尝试的准确率、执行错误与多次作答的通过率，再追踪训练重试的范围。"
---

两道题，每道允许独立答两次。第一题先对后错，第二题先超时、再答对。模型得了几分？如果第一反应是问“按作答次数算，还是按题目算”，就已经抓住了重点。

这一课固定到 rLLM 提交 `61cbf29b`。我们把四条教学数据交给**框架自己的汇总函数**，不调用远程模型。

## 1. 从终端展示追到分母

先看 [命令行打印结果的位置](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/cli/eval.py#L491-L500)。`Accuracy` 后面写着 `correct/total`，`Errors` 另列。继续追到 [EvalResult.from_items](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/eval/results.py#L64-L85)，找到这四行。

```python
total = len(items)
correct = sum(1 for item in items if item.is_correct)
errors = sum(1 for item in items if item.error is not None)
score = correct / total if total > 0 else 0.0
```

每个 `item` 是一次作答记录。只要超时也以一条记录交给这个函数，它就占一个分母。正确与报错分别计数。再往下看，`attempts` 大于 1 时，还要按题号 `idx` 分组，计算每道题有多大机会在指定次数内至少成功一次。

| 题号 idx | 尝试 attempt | 判对 | 执行错误 |
| --- | --- | --- | --- |
| 0 | 0 | 是 | 无 |
| 0 | 1 | 否 | 无 |
| 1 | 0 | 否 | timeout |
| 1 | 1 | 是 | 无 |

## 2. 在普通电脑运行真实汇总函数

需要 Git、Python 3.10 以上，用 macOS、Linux 或 WSL 终端。先取固定版本，已有本仓库完整源码可直接进入 `frameworks/rllm`。

```bash
git init rllm-lab
cd rllm-lab
git fetch --depth=1 https://github.com/rllm-org/rllm.git 61cbf29be16c91f6dd8ae1fde97a248904c5f4c4
git checkout --detach FETCH_HEAD
```

为避免导入训练栈，把两个原始文件原样复制到临时目录。`results.py` 负责计数，`paths.py` 提供路径工具。下面是一整段 Bash 命令，直接复制。最后一行右括号也要保留。

```bash
demo=$(mktemp -d)
mkdir -p "$demo/rllm/eval"
cp rllm/paths.py "$demo/rllm/"
cp rllm/eval/results.py "$demo/rllm/eval/"
(cd "$demo" && python3 -BS - <<'PY'
from rllm.eval.results import EvalItem, EvalResult
items = [
    EvalItem(0, 1, True),
    EvalItem(0, 0, False, attempt=1),
    EvalItem(1, 0, False, error="timeout"),
    EvalItem(1, 1, True, attempt=1),
]
res = EvalResult.from_items("demo", "offline", "sample", items, attempts=2)
print(res.summary_table())
PY
)
```

本站在锁定版本上运行的结果如下。

```text
Results:
  Accuracy:  50.0% (2/4)
  Errors:    1
  pass@1:    50.0%
  pass@2:    100.0%
```

每道题随机抽一次，两道题各有一半机会答对，所以 `pass@1` 是 50%。每道都取两次，则两道都至少有一次正确。100% 只适用于这个预算。这里把超时计为一次未通过的尝试，无法推断当时模型本来会写出什么。

<details>
<summary>假如把两次成功集中到第 0 题，哪些指标会变？</summary>

把第二行改成 `EvalItem(0, 1, True, attempt=1)`，第四行改成 `EvalItem(1, 0, False, attempt=1)`。每次尝试的准确率仍是 2/4，错误数仍是 1，但只有第 0 题能通过。两次机会下的通过率降到 50%。同一个总分掩盖了会做的题目范围。

</details>

## 3. 区分主动多答与失败重试

想跑模型时可以按[上游 CLI 指南](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/docs/quickstart-cli.mdx)单独安装和配置模型服务，再执行 `rllm dataset inspect gsm8k -n 3` 看题，`rllm eval gsm8k --max-examples 20` 小规模评估。可能下载数据并产生推理费用，本站上面的成绩来自构造数据。

再切换到另一条路径，读[训练引擎的 process_task_with_retry](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/engine/agentflow_engine.py#L458-L524)。`task_id` 加 `rollout_idx` 标识一份作答。内部失败后仍用同一个标识，先尝试清理旧的模型请求记录，再重跑这份作答的完整流程。清理失败会记警告。按[基础配置](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/trainer/config/rllm/base.yaml#L36-L38)，最多共尝试 3 次，耗尽后默认抛错。别据此推定上面的命令行评估也总会重试三次。

**排障题**　助手给出了文本，为什么还可能不能用于训练？读[请求记录对齐检查](https://github.com/rllm-org/rllm/blob/61cbf29be16c91f6dd8ae1fde97a248904c5f4c4/rllm/engine/agentflow_engine.py#L119-L183)。评估器有时只需要文字，训练常要逐个词元算损失。已有请求记录却缺少词元编号时，严格模式可能报错。完全没拿到记录时还有单独的告警分支，不能一概认定会重试。

下一步到[系统实战第一节](/systems/1/)，检查哪些位置需要模型自己的词元编号。
