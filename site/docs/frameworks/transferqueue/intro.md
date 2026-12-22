---
id: intro
title: "TransferQueue · 写进队列的半份回答，训练端能读吗？"
sidebar_label: "TransferQueue 入门"
description: "沿着两次 kv_update 追踪字段从存储到就绪的变化。在普通电脑模拟回执丢失，查清重复追加会多出哪几个词元。"
---

模型刚写出半份答案，等工具返回后才能接着写。如果训练端现在就把它读走，后半段就丢了。为了让几台机器协作，我们得回答两个不同的问题。**存储端手里有什么？训练端现在能拿什么？**

这次只追一个字段，读 [TransferQueue 的分块写入示例](https://github.com/Ascend/TransferQueue/blob/b6baf34eec35038564dfee47fdf5bc93827aee78/tutorial/02_kv_interface.py#L157-L181)，固定版本 `v0.1.12`，提交 `b6baf34e`。可以先做下方的 Python 实验，全程无需 Ray 或显卡。

## 1. 先给一条回答找地址

把一个分区（`partition_id`）想成一个班的作业柜。柜子里每个格子的编号叫 `key`，同一格可以分别放题目、回答和分数，每一项叫字段。今天只看一个刚开始写的 `response` 字段。词元是模型读写文字的小片段，图省事，用 1 到 4 表示它们的编号。

先遮住最后一列。假设第一块已经存了，模型还能继续追加。你会在哪一行允许训练端读走回答？

| 时刻 | 存储里已有的词元 | 这次写入的参数 | 新读者能看到完整回答吗？ |
| --- | --- | --- | --- |
| 第一块写完 | 1、2 | `finalize=False` | 不能，这一字段仍未就绪 |
| 第二块写完 | 1、2、3、4 | `finalize=True` | 可以，`response` 已就绪 |
| 应用更新状态标签 | 1、2、3、4 | `status=finish` | 回答本来就可读，标签另有用途 |

## 2. 追踪一次真实 API 调用

打开上面示例，搜 `Step 5`。第 161 行先写第一块，第 171 行的第二次写入如下。

```python
tq.kv_update(
    key=response_key,
    partition_id=partition_id,
    fields={"response": torch.tensor([3, 4])},
    merge_fn=lambda old, new: torch.cat([old, new]),
    finalize=True,
)
```

`torch.cat` 把旧张量与新张量按顺序拼接。第一块创建新字段时没有旧值，直接保存。第二块才需要合并。沿着代码读三个探针。

1. [kv_describe](https://github.com/Ascend/TransferQueue/blob/b6baf34eec35038564dfee47fdf5bc93827aee78/transfer_queue/interface.py#L658-L670) 能描述未就绪字段，在第一次写后查 `unfinalized`。
2. [kv_exists](https://github.com/Ascend/TransferQueue/blob/b6baf34eec35038564dfee47fdf5bc93827aee78/transfer_queue/interface.py#L673-L695) 报告已有键的**就绪字段**。要查 `response` 是否在返回的列表中。单看键存在，只能说明这个格子存在。
3. 回到示例第 178 行，看 `kv_batch_get` 取回 `response` 后的断言。它校验了完整的四个词元。

## 3. 让成功回执丢失一次

在 macOS、Linux 或 Windows 的 WSL 终端复制以下整段。用 Python 3 的列表复现拼接规则，只模拟一个写入者。它不会启动真实队列。

```bash
python3 - <<'PY'
answer = [1, 2]
chunk = [3, 4]
for committed in (False, True):
    stored = answer.copy()
    if committed:
        stored.extend(chunk)  # 服务端完成，客户端没收到回执
    stored.extend(chunk)      # 客户端看到超时，无条件重发
    print(committed, stored)
PY
```

预期会看到两行。

```text
False [1, 2, 3, 4]
True [1, 2, 3, 4, 3, 4]
```

在客户端眼里两次都是超时。第一次重发补齐了数据，第二次却重复了两个词元。对照 [kv_update 的超时说明](https://github.com/Ascend/TransferQueue/blob/b6baf34eec35038564dfee47fdf5bc93827aee78/transfer_queue/interface.py#L784-L822)，写操作超时后，存储端仍可能完成合并。

## 4. 把问题带回工程现场

建议在应用层给每块附上尝试编号、块序号和内容摘要。重发前核对同一次尝试已提交到哪一块。如果业务要求重复提交无额外效果，还要保证“记录块号”和“追加内容”一起生效，并处理并发写入。单单提前查一次再追加仍有竞争窗口。

<details>
<summary>如果两段文字真的相同，按内容删除重复块可行吗？</summary>

可能误删。连续两次出现相同数字可以是模型的正常回答。核对同一尝试的块号才能区分“又生成一块”和“旧请求重发”。相同块号对应不同内容时，应停下核查写入者和生成版本。

</details>

**适用范围**　本例使用 SimpleStorage 的语义，字段从未就绪变为就绪。已拿到元数据的读者可能仍能看到后来被重新隐藏的值，不能把 `finalize=False` 当作撤回已发布内容的保证。字段可读也不代表评分完成或整条会话已结束。

接下来读[两版 verl 的补发实验](/docs/labs/verl-reissue/)，找出“回答内容存在”之外，还差哪条完成记录。
