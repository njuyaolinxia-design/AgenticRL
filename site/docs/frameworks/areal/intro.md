---
id: intro
title: "AReaL · 第 7 步的目录已出现，为什么还从第 4 步恢复？"
sidebar_label: "AReaL 入门"
description: "用 AReaL 原始检查点模块做一次临时目录实验，观察 LATEST 切换前后的恢复位置，区分文件出现、发布和可恢复性。"
---

上次训练保存到第 4 步。第 7 步又开始保存，一半文件写完时机器断电。你在磁盘上看见 4 和 7 两个目录，选哪个？

要先确认哪一份被正式发布。本节跟读 AReaL 提交 `0d9916e5` 的分代检查点协议，再用临时目录运行同一版代码。只需要 Git 和 Python 3.10 以上。

## 1. 找到恢复程序真正读取的入口

检查点是能让训练继续的一组状态。除了模型参数，还可能有优化器的历史、数据读取位置、随机数状态。分代保存时，每次先创建独立目录，避免正在写的新内容覆盖上一份可用状态。

打开[目录和指针定义](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/checkpoint_pointer.py#L17-L40)。`LATEST` 是一个小文件，记录代号、全局步数和参与保存的引擎名字。它像目录页上的一行索引，恢复程序按它去找数据。

| 时刻 | 第 4 步 | 第 7 步 | `LATEST` 指到哪一步 |
| --- | --- | --- | --- |
| 第 4 步发布后 | 已发布 | 尚未开始 | 4 |
| 第 7 步准备中 | 仍可用 | 已有目录 | 4 |
| 第 7 步成功发布 | 可清理 | 已发布 | 7 |

读[发布函数](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/checkpoint_pointer.py#L246-L296)，从第 272 行开始看这个顺序。

```python
with os.fdopen(fd, "w") as f:
    f.write(record_json)
    f.flush()
    os.fsync(f.fileno())
os.replace(tmp_path, latest_path(save_root))
_fsync_directory(save_root)
```

先把指针写进临时文件，刷新缓冲并请求落盘。再以同目录内的替换操作切换入口，并尝试同步目录。这个协议依赖底层文件系统的替换语义。旧代清理放在切换之后，避免新入口还没生效就把旧数据删掉。

## 2. 在普通电脑做一次切换实验

在 macOS、Linux 或 WSL 终端取固定版本。已有本站完整源码时，直接进入 `frameworks/AReaL`，跳到第二段。

```bash
git init areal-lab
cd areal-lab
git fetch --depth=1 https://github.com/areal-project/AReaL.git 0d9916e5d8ea43917793aec2e192a679d79e243f
git checkout --detach FETCH_HEAD
```

下面整段复制运行。在临时目录只复制原版指针模块，用 Python 标准日志替代框架的彩色日志。两个空目录代替真实模型数据，测试时不会接触训练存档。

```bash
demo=$(mktemp -d)
mkdir -p "$demo/areal/utils"
cp areal/utils/checkpoint_pointer.py "$demo/areal/utils/"
printf 'from logging import getLogger\n' > "$demo/areal/utils/logging.py"
(cd "$demo" && python3 -BS - <<'PY'
from tempfile import TemporaryDirectory
from areal.utils import checkpoint_pointer as ck

with TemporaryDirectory() as root:
    engines = ["default"]
    _, a = ck.prepare_generation(root, 4, engines)
    ck.publish_latest(root, a.to_json())
    _, b = ck.prepare_generation(root, 7, engines)
    print("prepared", ck.read_latest(root).global_step)
    ck.publish_latest(root, b.to_json())
    print("published", ck.read_latest(root).global_step)
PY
)
```

本站在上述快照实测得到以下输出。

```text
prepared 4
published 7
```

试着注释掉 `ck.publish_latest(root, b.to_json())` 再运行，最后一行还是 4。对照[新一代未提交测试](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/tests/test_checkpoint_pointer.py#L48-L60)，那里还用 `resolve_checkpoint` 验证最终找到的是第 4 步的数据目录。

## 3. 什么情况下宁可停下来检查？

<details>
<summary>保存时有作答模型 actor 和估值模型 critic，恢复时只要 actor，能继续吗？</summary>

这条分代路径会检查引擎集合是否相同。两者不符会抛出 `CheckpointConsistencyError`。另一个测试把 `LATEST` 改成无法解析的内容，即使还能找到旧格式的存档，也会显式报错。见[两类故障的测试](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/tests/test_checkpoint_pointer.py#L63-L103)。

</details>

刚才用空目录也能发布，恰好说明了实验的边界。[检查函数](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/checkpoint_pointer.py#L141-L170)核对引擎集合和目录是否存在。它没有逐个检查所有张量的内容。生产作业还需要检查各分片是否完整、读取是否成功，并比较恢复前后一步的训练结果。

## 4. 把实验放回真正的作业

先读 [RecoverConfig](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/api/cli_args.py#L3801-L3827)，这版默认关闭恢复。即使设置了重试次数，也要检查恢复开关和保存周期。再读[控制器条件](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/utils/recover.py#L203-L230)，这套指针逻辑适用于单控制器且非多进程排名的路径，该版本还明确拒绝 GatewayTrainController v2 的恢复请求。

下一步去 [slime 实验](/docs/frameworks/slime/intro/)。假如模型只保存到第 4 步，已经生成的第 5 至 7 批回答是否还能复用？
