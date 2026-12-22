---
slug: areal-publish
title: 两次故障都留下了第 4 和第 7 步，为什么恢复结果不同？
description: 给 AReaL 的检查点发布过程制造两次故障。磁盘上留下的目录相同，恢复程序却选了不同的版本。用两处源码和一个小实验查清原因。
authors: [editor]
tags: [AReaL, 可靠性]
---

我给 AReaL 的保存过程制造了两次故障。两次打开存档目录，看到的文件夹一模一样。

```text
generation_step00000004
generation_step00000007
```

第一次，恢复程序选择了第 4 步。第二次，它一边警告清理失败，一边选中了第 7 步。**单看目录列表，我甚至没法判断新存档有没有发布成功。**

<!-- truncate -->

## 先让保存过程停在半路

[上一篇写两版 verl](/blog/why-rollouts-repeat/)时，我关心哪些作答已经完成，重启后还能少发几个采样请求。这次换了一个问题。哪怕四份回答都已经交齐，模型用这些回答学到的东西，究竟保存到了哪一步？

我用了 AReaL 的[分代检查点模块](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/checkpoint_pointer.py#L213-L230)，固定提交 `0d9916e5`。所谓分代，就是把不同训练步的存档分开放。`prepare_generation` 先准备新目录，`publish_latest` 再把名叫 `LATEST` 的小文件指向新一代。恢复程序会读这份索引去找存档。

我先发布第 4 步，再为第 7 步准备目录，停在发布之前。此时第 7 步已经能在文件夹列表里看见了。调用 `read_latest` 读出 4，调用 `resolve_checkpoint` 也找到了第 4 步的清单目录。这个结果和[上游未完成写入测试](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/tests/test_checkpoint_pointer.py#L48-L60)一致。

接着我想知道，**如果第 7 步发布时出了错，“出错”本身能否告诉我该回退？**

## 第一次让索引切换失败，第二次让清理失败

我在临时目录里，用 Python 标准库的 `patch` 暂时替换一个文件操作，让它在指定位置抛出异常。每次只改一处，然后重新打开索引，并检查恢复函数实际返回的路径。

| 观察时刻 | 存档目录 | `LATEST` | 恢复函数找到的清单 |
| --- | --- | --- | --- |
| 刚准备第 7 步 | 4 和 7 | 4 | 第 4 步 |
| 替换索引时报错 | 4 和 7 | 4 | 第 4 步 |
| 再次发布，删除旧目录时报错 | 4 和 7 | 7 | 第 7 步 |

答案藏在[发布函数的执行顺序](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/checkpoint_pointer.py#L269-L296)里。

第一次故障发生在第 276 行的 `os.replace`。代码准备把刚写好的临时索引换成正式索引。我让这个替换操作在生效前直接抛错，旧索引原封未动。

第二次我让替换正常完成，在第 286 行尝试删除旧目录时才报错。函数捕获了异常并记下警告。日志开头有一句很容易被我忽略的话。

```text
Published checkpoint step 7 but could not remove the previous generation
```

读到后半句的「无法删除」，先往前看一眼，前半句已经说了「第 7 步已发布」。这一次该排查旧目录占用的空间和删除权限。若只因这条警告就把训练回退到第 4 步，反而会重做已经保存的更新。

## 亲自换掉一次文件操作

先完成[AReaL 教程第二节](/docs/frameworks/areal/intro/)，保留同一个 Bash 终端里的 `demo` 变量。下面会重新开一个临时存档目录，只在这个独立的 Python 进程里模拟错误。请保持代码中的 `TemporaryDirectory`，不要把路径换成训练作业的真实存档。

```bash
(cd "$demo" && python3 -BS - <<'PY'
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from areal.utils import checkpoint_pointer as ck

def inspect(root):
    dirs = sorted(p.name for p in Path(ck.generations_root(root)).iterdir())
    source = ck.resolve_checkpoint(root, ["default"])
    step = ck.read_latest(root).global_step
    print(dirs, "LATEST", step, "load", Path(source.manifest).parent.name)

with TemporaryDirectory() as root:
    _, a = ck.prepare_generation(root, 4, ["default"])
    ck.publish_latest(root, a.to_json())
    _, b = ck.prepare_generation(root, 7, ["default"])
    inspect(root)

    with patch.object(ck.os, "replace", side_effect=OSError("switch failed")):
        try:
            ck.publish_latest(root, b.to_json())
        except OSError as err:
            print(err)
    inspect(root)

    with patch.object(ck.shutil, "rmtree", side_effect=PermissionError("cleanup failed")):
        ck.publish_latest(root, b.to_json())
    inspect(root)
PY
)
```

三次打印的 `LATEST` 应依次是 4、4、7。警告可能先于普通输出显示，因为两类信息走不同的输出通道。对照 `load` 后的实际目录，就能判断读者看见了哪一代。

## 现在我会给故障记录多加三行

下次遇到“保存失败”，我会先留下这三项证据，再决定是否回退。

1. **最后失败的操作。** 保留错误栈和发生时间。写模型分片、替换索引、清理旧目录，各自失败的后果不同。
2. **读取方选中的进度。** 保留 `LATEST` 原文、训练步数、参与保存的引擎名字，以及恢复函数解析出的实际路径。发现指针损坏或配置不匹配时，先查清原因，别直接把数字改成最大的目录号。
3. **实际加载的结果。** 逐项核对模型分片、优化器历史和数据读取位置。用同一批固定输入比较恢复前后的一步计算，查有没有少读或重复消费样本。

这次我还复跑了上游的 10 项指针测试，全部通过。实验只用了临时目录和代替模型数据的空目录。空目录也能通过这里的[目录检查](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/checkpoint_pointer.py#L141-L170)，恰好说明第三项证据要另外收集。真实多机断电、远程文件系统的行为和 GPU 上的训练续跑都还没有在这里验证。
