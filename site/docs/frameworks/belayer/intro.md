---
id: intro
title: "Belayer · 工具恢复后，文件多写了一行吗？"
sidebar_label: "Belayer 入门"
description: "运行 Belayer 的九项 CPU 校验测试，区分重复写入、状态丢失和执行到一半，核对检查点的恢复边界。"
---

让助手修代码，每完成一步就向文件末尾写一条记录。第 2 步刚写完，进程断了。恢复后你看到助手说“成功”。现在最有说服力的证据在哪里？

打开文件。如果 `STEP_2_DONE` 出现两次，就得查它是不是被重放了。工具对外部世界留下的改变叫**副作用**。本节读 Belayer 的校验工具，提交 `9102256a`。可以在普通电脑跑真实单元测试，不用 Docker、GPU 或模型服务。

## 1. 先确定应该恢复到哪一步

打开[故障阶段与预期进度](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/tools/validate_swe_checkpoint_correctness.py#L393-L402)。在这组实验里，`step_idx` 表示注入故障的步骤。前缀长度表示从第 1 步起应该完整保留的连续步骤数。

```python
if phase == "after_checkpoint_ready":
    return int(step_idx)
return max(0, int(step_idx) - 1)
```

把 `step_idx` 代成 3。若故障发生在第 3 步中间，预期前缀长度为 2，从第 3 步继续。若第 3 步的检查点已经就绪，预期保留 3 步，从第 4 步继续。这是这套测试的恢复约定。

## 2. 看一份故意造坏的恢复结果

读[上游测试里的 expected 与 actual](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/tests/test_validate_swe_checkpoint_correctness.py#L31-L60)。假定完整保留两步，先自己逐行找异常。

| 检查项 | 预期 | 观察到的结果 |
| --- | --- | --- |
| 第 2 步完成行数 | 1 | 2 |
| 重要文件还在吗 | 在 | 不在 |
| 第 3 步的开始标记 | 没有 | 有开始，没有结束 |
| 临时配置文件 | 没有 | `config.tmp` 仍在 |

<details>
<summary>展开对照三个异常字段</summary>

第 2 步的历史行多了一条，触发 `duplicate_effect`。重要文件消失，触发 `lost_effect`。第 3 步超过了预期进度并且只有开始标记，加上遗留的临时文件，触发 `partial_effect`。三个标志可以同时为真。还要继续看明细，因为配置内容不一致也可能触发 `lost_effect`。

</details>

## 3. 直接运行校验工具的测试

准备 Git 和 Python 3.10 以上。在 macOS、Linux 或 WSL 的一个新目录打开终端，复制以下命令。只取这个项目的固定提交，不下载模型或初始化容器子模块。已有本站完整源码的读者直接进入 `frameworks/Belayer`，执行最后一行。

```bash
git init Belayer-lab
cd Belayer-lab
git fetch --depth=1 https://github.com/Zhou-jiecheng/Belayer.git 9102256a10741f74727b3e9e6e5826a11295a72c
git checkout --detach FETCH_HEAD
python3 -IB swe-rl/tests/test_validate_swe_checkpoint_correctness.py
```

本站用这个快照运行了最后一行，输出末尾如下。耗时因机器而异。

```text
Ran 9 tests in 0.006s

OK
```

再单跑刚才看的案例。`-v` 会打印用例名，便于确认自己跑对了地方。

```bash
python3 -IB swe-rl/tests/test_validate_swe_checkpoint_correctness.py -v \
  TestValidateSweCheckpointCorrectness.test_detect_semantic_anomalies
```

预期通过一项。现在回到[异常检测实现](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/tools/validate_swe_checkpoint_correctness.py#L673-L718)，搜 `Counter`。它给每种完成记录计数，实际出现次数超过预期就能发现重复。若改成只看有没有出现过，第二条同名记录就会被漏掉。

## 4. 设计一个会漏报的反例

假设原本应先把文件移走，再创建同名文件。恢复后两步的完成标记数量都对，但执行顺序颠倒。仅比较历史行的次数能发现吗？

计数不能反映顺序。应另存动作序号，比较文件内容、校验摘要和期望终态。若动作提交给了外部服务，还要在服务端查操作编号。本次九项测试使用构造数据和替身，不能证明真实容器、进程或云服务已经恢复。

回到[系统实战第六节](/systems/6/)，再为 D 的写入请求列出两项你愿意相信的恢复证据。
