---
id: intro
title: "AReaL · 从第 4 步恢复，还能接多少采样任务？"
sidebar_label: "AReaL 入门"
description: "运行 AReaL 的检查点指针和异步采样容量模块，分清恢复步号、并发上限与策略滞后，再与 verl 的分组淘汰和等待条件对照。"
---

上次训练保存到第 4 步。第 7 步又开始保存，一半文件写完时机器断电。你在磁盘上看见 4 和 7 两个目录，选哪个？

先确认哪一份被正式发布，再看重启后能发多少新任务。按顺序读可以做两次小实验。只想看异步采样，可直接跳到[派发前的容量检查与 verl 对照](#async-admission)。两项实验只取 AReaL `0d9916e5` 的独立模块，需要 Git 和 Python 3.10 或更新版本，无需安装训练框架或使用 GPU。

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

## 2. 在普通电脑做一次切换实验 {/* #get-code */}

在 macOS、Linux 或 WSL 终端取固定版本。本地已有 `frameworks/AReaL` 且版本一致时，直接进入该目录，跳到第二段。

```bash
git init areal-lab
cd areal-lab
repo=https://github.com/areal-project/AReaL.git
rev=0d9916e5d8ea43917793aec2e192a679d79e243f
git fetch --depth=1 "$repo" "$rev"
git checkout --detach FETCH_HEAD
git rev-parse --short=8 HEAD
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

想看一次失败发生在切换前，另一次发生在切换后，保留刚才的终端，去读[两次故障留下了相同的目录](/blog/areal-publish/)。接下来我们沿着成功恢复的路径走。

## 5. 训练跟不上，下一条采样请求还该发吗？ {/* #async-admission */}

[AReaL 论文](https://arxiv.org/abs/2505.24298)里的采样端持续生成回答，训练端攒够一批就更新模型。好处是短任务不用每次都等最慢的一份。难处是前面做得太快，排队的回答可能在轮到训练时已经落后很多版。这里的「准入」指调度器决定是否允许一份新的采样任务开始执行。

### 第一步，算一笔能接多少任务的账

打开 [AReaL 的 `get_capacity`](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/infra/staleness_manager.py#L79-L113)。假定当前版本是 5，每批消费 4 份，最多允许落后 1 版，最多并发 32 份。此前累计接收 24 份，另有 4 份正在跑。凭空位看，似乎还能开 28 份。把另一项限制也算进去。

| 要看的量 | 代入数字 | 结果 |
| --- | --- | ---: |
| 剩余并发位 | 32 − 4 | 28 |
| 到目前为止允许的累计份数 | (版本 5 + 滞后 1 + 1) × 4 | 28 |
| 扣掉已接收和运行中任务后，还能接几份 | 28 − 24 − 4 | 0 |

取两项余量中更小的一项，得到 **0**。如果有一份结束并验收通过，运行中少 1、累计接收多 1，两者之和仍是 28。要是训练端前进到版本 6，就多出一批、也就是 4 份额度。

这里的 `accepted` 是累计计数，已经用于训练的也在里面。一次任务可能生成多个回答，不能把这列直接当成词元数。跟读[创建管理器的位置](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/infra/workflow_executor.py#L1245-L1263)，这条路径会按数据并行规模换算本地并发量和批量，并将 `max_head_offpolicyness` 传给 `max_staleness`。表中给的是换算后的数。再看[派发条件](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/infra/workflow_executor.py#L430-L435)，还得满足执行器未暂停、输入队列没满。

### 第二步，模拟一次第 4 步后的重启

接上面的检查点例子。假设恢复记录里最后一步是 4，这条[训练器初始化路径](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/trainer/rl_trainer.py#L612-L635)用 `global_step + 1` 得到版本 5。新进程里的计数从零开始。如果只恢复版本，管理器会把历史 5 批的额度也当成新空位。猜猜从零开始会误放行几份。

在[第二节第一段](#get-code)取到的 AReaL 根目录中运行。下面只复制原版容量模块，并从同版 [`RolloutStat` 定义](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/api/io_struct.py#L414-L419)截出四个计数器，避免导入整套训练依赖。行号与提交绑定。模型版本由 `Model` 模拟，实验没有启动采样服务。

```bash
(
  set -e
  work=$(mktemp -d)
  mkdir "$work/areal"
  cp areal/infra/staleness_manager.py "$work/"
  {
    echo 'from dataclasses import dataclass'
    sed -n '414,419p' areal/api/io_struct.py
  } > "$work/areal/api.py"
  cd "$work"
  python3 -BS - <<'PY'
from staleness_manager import StalenessManager

class Model:
    version = 5

    def get_version(self):
        return self.version

model = Model()
m = StalenessManager(model, max_concurrent_rollouts=32,
                     consumer_batch_size=4, max_staleness=1)
print("只恢复版本", m.get_capacity())
m.on_version_recovered(model.version)
print("补回计数", m.get_capacity())
for _ in range(m.get_capacity()):
    m.on_rollout_enqueued()
    m.on_rollout_submitted()
print("发满以后", m.get_capacity())
for _ in range(4):
    m.on_rollout_accepted()
print("验收四份", m.get_capacity())
model.version += 1
print("训练前进一步", m.get_capacity())
PY
)
```

```text
只恢复版本 28
补回计数 8
发满以后 0
验收四份 0
训练前进一步 4
```

对照[恢复回调](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/areal/infra/staleness_manager.py#L115-L131)，它把 `accepted` 设为 `5 × 4 = 20`，刚好扣掉多算的 20 份。这是容量计算的起点，不能据此认定恢复出了 20 份真实回答。上游[回归测试](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/tests/test_staleness_manager.py#L769-L812)也检查了还有任务在运行的情形。

<details>
<summary>把 max_staleness 改为 0，补回计数时还能发几份？</summary>

还可以发 4 份。版本 5 对应的这一批仍得生成。此时允许累计接收 24 份，扣掉 20 份历史额度，还剩一批。若把并发上限也降到 2，一次只够发 2 份，后面的模拟就要改成分两次发、分别验收。

</details>

### 第三步，与 verl 对读同一个「1」

固定 verl `c147f56`，只看 v1 异步训练的流式数据加载器。[这里读取题目标记里的步号](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L554-L572)。它计算的跨度包含起始步，等于 `当前步 − 题目标记步 + 1`。假设题目标在第 5 步，当前第 6 步，步号只差 1，跨度已经是 2。

设 `max_off_policy_threshold=2`。分别试读两条互斥的策略分支。

| 策略 | 检查对象 | 到第 6 步会怎样 |
| --- | --- | --- |
| [`drop`](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L1108-L1116) | 已完成的训练组 | 跨度为 2，未超过阈值，不因这一条淘汰。拖到第 7 步，跨度为 3 才超限 |
| [`wait`](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L1130-L1137) | 还在排队或运行的组 | 跨度已达到 2，哪怕其他可用组够一批，也暂不放行这一批 |

在这一版中，异步训练的 [`wait` 不能配阈值 1](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/streaming_dataloader.py#L795-L800)。AReaL 上面算的是派发容量，verl 这里查的是题目跨度。**两个数不能机械换算**，也都无法单独说明长回答的每一段实际用了哪版权重。去[跨版本续写练习](/docs/advanced/async/)再查逐段记录。

下一步去 [slime 实验](/docs/frameworks/slime/intro/)。假如模型只保存到第 4 步，已经生成的第 5 至 7 批回答是否还能复用？
