---
id: intro
title: "OpenRLHF · 判错、未结束和评分超时，能都记零分吗？"
sidebar_label: "OpenRLHF 入门"
description: "从多轮环境的 reset 和 step 读到单轮远程奖励的失败路径，写一个可复算的小评分器，检查缺值与合法零分。"
---

助手第一次说“先算 3 × 2”，第二次才给出总价 7。第一步该打几分？如果第二步的评分服务掉线，又能打几分？先把**这一步是否结束**和**判卷人是否给分**分开记录。

本节固定到 OpenRLHF 提交 `69686e5d`，对照两条独立路径。前半看多轮环境怎样与模型对话，后半看单轮执行器怎样拿远程分数。

## 1. 读懂一次环境交互

打开[多轮环境示例](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/examples/python/agent_func.py#L9-L72)，依次搜 `reset`、`step` 和 `done`。

- `reset` 给出最初的观察，例如题目文字。
- `step` 收到当前动作，可以返回下一条提示、奖励和是否结束。
- `done` 为真表示本轮交互结束。`rewards` 用于奖励计算，`scores` 还可用于筛选样本。

这个演示环境在结束时随机给分，适合检查数据怎么流动。要检验模型有没有做对题，得先换一个能复算的判据。

```python
done = self.step_idx >= self.max_steps
reward = torch.randint(0, 2, (1,)).float() if done else torch.tensor(0)
```

还有一个容易看漏的细节。`step_idx` 从 0 开始，在判断之后才加 1。假如把 `max_steps` 固定成 2，只看这段示例逻辑，第三次调用 `step` 才会使 `done` 为真。

## 2. 把随机分数换成可以核验的规则

在 macOS、Linux 或 WSL 的终端用 Python 3 运行。下面是一个教学用评分器，用纯 Python 模拟输入和返回字段。它接受精确的答案字符串，省略框架需要的张量和异步接口。

```bash
python3 - <<'PY'
def grade(action, done, available=True):
    if not done:
        return False, 0, "continue"
    if not available:
        return True, None, "retry_verifier"
    return True, int(action.strip() == "7"), "scored"

for args in [("3 * 2", False), ("7", True), ("9", True), ("7", True, False)]:
    done, reward, state = grade(*args)
    print(done, reward, state)
PY
```

```text
False 0 continue
True 1 scored
True 0 scored
True None retry_verifier
```

第一行还在途中，本例约定不给中间奖励。第三行已经判错。第四行生成已结束，评分却仍未完成。`None` 表示没有结果。`if not reward` 会同时命中 0 和 `None`，查缺值时应使用 `reward is None`。

## 3. 真实远程请求失败后，再往下追一层

现在打开[单轮执行器的输出与奖励请求](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/openrlhf/utils/agent.py#L271-L311)，先看 `output` 中 `reward` 和 `scores` 的初始值。注意这里的 `reward` 是单数。

1. 成功拿到结果时，先取 `scores`。只有它是 `None` 时才回退到 `rewards`。合法的 `scores=0` 会保留。
2. 走 [HTTP 分支](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/openrlhf/utils/agent.py#L332-L370) 时，单次请求总超时参数为 180 秒，内层最多尝试 5 次，失败后等待 1 秒。端点是在重试循环外选的，不能把重试次数当作切换了几台服务器。
3. 尝试耗尽会抛出异常。外层捕获并写日志，这时初始的两个缺值可能原样返回。继续看[训练端的经验构造](https://github.com/OpenRLHF/OpenRLHF/blob/69686e5d108af8dfa7f8bcdbd9b5f741b1591a71/openrlhf/trainer/ppo_utils/experience_maker.py#L146-L161)，该分支按首个样本的 `rewards` 判断是否需要奖励模型。需要却没配置模型组时会报错。

<details>
<summary>有 8 份回答，7 份拿到了分数，一份超时。先查哪一项？</summary>

按尝试编号找到原回答和判卷请求，核对它是否真的缺分，再检查组批前对每份样本做了哪些校验。首份有分不保证后面七份都有。能重评时，在相同判分规则下重评原回答。若只能搁置该组，要把原因和数量记入覆盖率报告。

</details>

**边界**　上述重试次数来自这一版的单轮 HTTP 分支。多轮环境可自定义评分逻辑，不能把这一组参数照搬到任意工具调用中。本站没有发起远程评分或训练。

下一步看[系统实战第二节](/systems/2/)，观察评分器颠倒对错后，策略为什么会朝错误方向更新。
