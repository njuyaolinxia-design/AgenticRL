---
id: intro
title: "Agent Lightning · 发送了两次请求，任务应该有几份？"
sidebar_label: "Agent Lightning 入门"
description: "对照 Agent Lightning 的入队路由、内存存储与接口测试，复现重复请求、编号误用和进程重启后的差异。"
---

客户端提交一道题，服务已经收到，网络却在回信前断了。客户端重发一次，同一道题会排进队伍两次吗？

这节课研究**入队幂等**。幂等的意思是，同一操作重复执行，产生的效果和执行一次相同。我们先看 Agent Lightning 提交 `3c7741de` 如何识别“同一次”，再找出这个保证在哪里失效。

## 1. 把请求和任务分开数

一道题允许独立答四次。每次作答叫一个 rollout，给它分配一个编号 `rollout_id`。为了让重试仍能找到原来的任务，客户端应在首次发送前确定编号并保留它。

| 操作 | 编号 | 期望效果 |
| --- | --- | --- |
| 第一次提交 | Q7-A | 创建第一份尝试 |
| 未收到回复，重发同一请求 | Q7-A | 找回第一份尝试 |
| 希望再独立回答一次 | Q7-B | 创建第二份尝试 |

**试着预测**　如果第三行仍然使用 Q7-A，却把题目改了，会覆盖之前的题目吗？

## 2. 沿着三处源码走一遍

打开 [入队函数 enqueue_rollouts](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/agentlightning/server/routes/rollouts.py#L95-L122)。`POST` 是客户端向服务器提交数据的请求。这个入口接收一批任务，逐个检查。

```python
if req.rollout_id is not None and req.rollout_id in _rollouts:
    results.append(_rollouts[req.rollout_id])
    continue
```

`continue` 会跳到下一个任务。命中旧编号后，后面创建新对象和初始化事件表的代码都不会执行。同一编号换了题目，也会取回旧题。如果一开始没有指定编号，后面的代码会生成新编号。第一次回复丢失后，再发一份也没编号的请求，就缺了对应依据。

再看[存储定义](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/agentlightning/server/store.py#L3-L18)。`_rollouts` 是这份服务进程内的字典。最后对照[接口测试](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/tests/server/test_endpoints.py#L213-L243)，两次请求都返回 HTTP 201，第二次输入为 `DIFFERENT`，测试仍要求原题为 `a`，之前记录的事件仍只有一条。**只统计 201 的数量会把请求数误当成新增任务数。**

## 3. 在普通电脑重放三次请求

在 macOS、Linux 或 WSL 终端运行以下 Python 3 片段。用字典模拟上面的命中分支，省略鉴权、网络和执行器。

```bash
python3 - <<'PY'
jobs = {}
for key, prompt in [("Q7-A", "a"), ("Q7-A", "DIFFERENT"), ("Q7-B", "a")]:
    if key not in jobs:
        jobs[key] = prompt
    print(key, jobs[key], len(jobs))
jobs = {}  # 模拟新进程，之前未持久化
print("Q7-A" in jobs)
PY
```

三列依次是提交的编号、服务器记住的题目、任务总数。最后一行检查新进程还能否找到旧任务。

```text
Q7-A a 1
Q7-A a 1
Q7-B a 2
False
```

把第二个编号改成 Q7-C 再运行。最后一行之前会有 3 个任务。这正是每次重试都生成新编号的风险。

## 4. 再往前一步，跑真正的接口测试

完成[本仓库复现记录](https://github.com/njuyaolinxia-design/ai-infra-wendao/blob/main/references/CHECKS.md)中“准备源码”和“在临时环境复现其他三个项目”的依赖安装部分，保留同一个 Bash 终端中的 `BASE` 与 `PY`。只执行这一项用例。

```bash
(
  cd "$BASE/agent-lightning" || exit 1
  "$PY" -B -m pytest -q -c /dev/null -p no:cacheprovider -p no:asyncio \
    tests/server/test_endpoints.py::test_enqueue_with_client_rollout_id_is_idempotent
)
```

预期 `1 passed`。这次走了 FastAPI 测试客户端和实际路由，仍在一个进程内。服务重启和多个独立进程之间共享任务，需要另外测试。

<details>
<summary>入队只产生一个任务，能证明工具只执行了一次吗？</summary>

不能。任务内部仍可能发起多次工具调用。给每次调用独立的操作编号，并在真正写文件或创建资源的那一端检查执行记录。遇到相同任务编号配不同题目，还应在调用方校验输入摘要，避免重用旧答案。

</details>

下一步到 [Belayer 实验](/docs/frameworks/belayer/intro/)，从文件里查找工具重复执行的证据。
