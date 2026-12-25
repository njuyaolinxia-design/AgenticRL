---
title: 综合实验 · 在 verl 中跟踪一次多轮工具调用
sidebar_label: 11 · verl 多卡综合实验
description: 固定一版 verl，接入隔离的加法工具，沿 Ray 资源池追到更新代码，采集 Nsight Systems 时间线并做单变量对照。
---

import Term from '@site/src/components/Term';

import useBaseUrl from '@docusaurus/useBaseUrl';

[工程进阶](/infra/)　·　第四篇　·　单机双卡实验方案

**第一次接触 verl？** 先玩[一轮加法训练项目](/projects/verl/)，跟着第一题 `17 + 51` 找到源码入口、修复重复回信，再把六步训练跑完。用手机就能做网页练习，电脑上还能跑一份小型 Python 策略。这里把同一道题放进真正的双卡训练环境。网页与 CPU 练习的成绩都不会代替双卡实测。

想先练资源分配，可以去[问道峰设计一套训练平台](/missions/platform/)，试试训练过程中一张卡掉线怎么办。下面再进入多卡实验。

先规定验收标准。给模型一道加法题，要求它调用一次 `add_pair`，读到返回后再给最终答案。要能在记录里找出这一来一回，确认这批数据进入训练，最后回答换一个推理调度参数有没有改善整轮吞吐。

**验证范围**　本站已在 CPU 上跑过下方的 `check`，核对源码入口、数据、判分和上游启动器拼出的参数。还用合成文件测试了验收脚本。容器执行、GPU 训练、性能采集与优化收益均待真机验证。这里用合成题检查基础设施，不能据此判断模型数学能力。

## 1. 下载三个文件

把 <a href={useBaseUrl('/labs/arith_tool.py')} download="arith_tool.py">arith_tool.py</a>、<a href={useBaseUrl('/labs/prepare_pairs.py')} download="prepare_pairs.py">prepare_pairs.py</a>、<a href={useBaseUrl('/labs/run_pairs.sh')} download="run_pairs.sh">run_pairs.sh</a> 放在同一个 `pairs` 目录。也可直接用 [问道 AI Infra 的实验目录](https://github.com/njuyaolinxia-design/ai-infra-wendao/tree/main/site/static/labs)。以下命令从包含 pairs 的父目录开始，使用 Bash，路径不要带空格。

```bash
LAB="$PWD/pairs"
git clone --filter=blob:none \
  https://github.com/verl-project/verl.git verl-pairs
cd verl-pairs
git checkout --detach \
  c147f560992eda47e4b599f20d536b63c51d23a4
bash "$LAB/run_pairs.sh" check
```

已有相同版本的检出时，直接在该目录执行最后一行，先设置 LAB 为三个文件所在目录的绝对路径。检查模式不安装依赖，不启动容器或训练。

```text
OK 3 sums, 3 rejections (CPU only)
train 96 test 16 first 68
GSM8K scores 1/0/0, key prompt_1_0
verl source anchors OK
baseline argv OK
profile argv OK
variant argv OK
```

第一行验证固定加法程序与输入拒绝规则。第二行核对训练和测试题不重叠。第一道题是 17 + 51，答案为 68。第三行直接运行这一版的[数字判分函数](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/reward_loop/reward_score/gsm8k.py#L24-L76)，给 `#### 68`、`#### 67` 和 `68` 分别打 1、0、0 分。只答对数字也可能因为缺少规定的格式而丢分。附带的 `prompt_1_0` 是[尝试编号](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/tq_schema.py#L35-L56)的一个例子，表示题号为 prompt，第 2 次尝试的第 1 条轨迹。两个序号都从 0 开始。

剩下几行检查源码入口，并拦截上游启动脚本传给 uv 的参数。这里没有启动 Ray，也没有做 Hydra 配置解析。若 `argv OK` 没出现，先核对仓库版本、启动脚本是否改过，以及本机目录名是否含空格。

## 2. 沿着四个断点读调度

| 想查的问题 | 锁定版本里的位置 | 留下的证据 |
| --- | --- | --- |
| 谁启动控制器 | [main_ppo.py](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/main_ppo.py#L42) | run_ppo 的任务入口和 profiler 分支 |
| 谁分配两张卡 | [trainer_base.py](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/trainer_base.py#L931-L991) 与 [RayWorkerGroup](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/single_controller/ray/base.py#L433) | 画出角色到资源池的映射。主池的节点布局应为 [2]。查实际 rank 与设备，别把每个角色都额外算两卡 |
| 谁执行工具 | [agent_loop.py](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/agent_loop/agent_loop.py#L613) 和 [tool_agent_loop.py](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/agent_loop/tool_agent_loop.py#L315-L367) | 工具加载路径、调用解析、返回内容与下一轮消息 |
| 谁消费训练批次 | [更新入口](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/trainer_base.py#L1870-L1907) | 在日志里对照拟更新的批次、样本量和 update_actor 完成时间 |

**先查编号从哪里来。** 练习脚本选择 Hermes 格式。[解析器在这条路径创建调用时](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/agent_loop/tool_parser.py#L116-L124)填了工具名和参数，`tool_call_id` 可能为空。算术工具每次新建的容器名也无法单独对应到模型的哪次调用。

先用下面的模拟日志演练。甲和乙各发一次同名工具调用，乙先返回。你能指出是谁用了 18 毫秒吗？

```text
dispatch request=A turn=2 tool=0 attempt=1
dispatch request=B turn=2 tool=0 attempt=1
returned request=B turn=2 tool=0 attempt=1 ms=18
returned request=A turn=2 tool=0 attempt=1 ms=26
```

**尝试一次源码改动**　在独立实验分支做一次串联。先在工具派发前记录请求号、轮次、本轮工具序号和尝试号。把这组编号通过执行端的日志上下文传到工具开始与返回处，最后在追加到 messages 之前记录同一组编号和返回长度。给并发工具分别保存编号，重试时递增尝试号。不要把调试字段拼进模型输入或工具参数。保留原有异常与掩码处理。

**怎样验收**　把返回日志倒序，再把一行复制两次。B 仍应只对应一次 18 毫秒的执行。去掉 A 的返回行，检查报告应标明缺失。若只能拿到空编号或容器名，记录为无法配对，先补齐传递路径。

## 3. 单独验证工具和数据

下一阶段需要已配置好的 Linux 双 NVIDIA GPU 节点，Bash 4.4 或以上版本、足够的<Term id="vram">显存</Term>、共享内存和磁盘，兼容的驱动、uv、Docker 与 Nsight Systems。按[这一版的训练脚本](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/examples/grpo_trainer/run_qwen3_4b_fsdp.sh)准备依赖。脚本默认下载 Qwen3-4B，也可用 `export MODEL_PATH=/path/to/model` 指向本地兼容模型路径。仅在有计算预算的实验环境中继续。

```bash
nvidia-smi topo -m
nsys --version
docker pull python:3.12-slim
docker image inspect python:3.12-slim \
  --format '{{index .RepoDigests 0}}'
python3 "$LAB/arith_tool.py" --probe
uv run --frozen --all-packages \
  --extra vllm --extra fsdp \
  python3 "$LAB/prepare_pairs.py" --out "$LAB/data"
```

预期探针记录一次 `add_pair` 事件并返回 5。数据目录必须是新目录，防止覆盖旧数据。保留镜像摘要，复测时核对。工具把两个有界整数传给固定的加法程序，容器禁网、只读、限制进程和内存。它不会把模型输出当成命令。只在受信任的实验机上让宿主工作进程访问受控的 Docker 服务，不能把 Docker 套接字交给模型或沙箱。并发或多租户使用要另设隔离执行服务。

这个例子采用 [function_tool 接口](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/agent_loop/tools/function_tool.py#L67-L103)。函数签名和文档提供参数定义。训练进程导入它时注册工具，单独运行时进入探针。要保存工作区、文件或会话状态，请进一步阅读 [BaseTool](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/experimental/agent_loop/tools/base_tool.py) 的创建、执行与释放契约。

## 4. 先确认确实走了多轮

```bash
bash "$LAB/run_pairs.sh" baseline
```

脚本从固定的 <Term id="grpo">GRPO</Term> 配置出发，每批 8 道题，每题采样 2 次，共 16 条尝试，运行 6 步。这里固定题目顺序。总共会用掉 48 道训练题，每道生成两次，共 96 条训练尝试。第 6 步完成后保存模型和优化器，并用不同的 16 道题各生成一次做验证。保存完整模型、优化器和额外状态需要预留磁盘空间，重复运行前先检查剩余容量。

默认不用外部实验追踪。每次使用新目录并关闭自动恢复，避免误接上次的状态。复制开头 `Artifacts:` 右边的完整路径，后面用它来定位证据。

1. 在训练日志和 Ray worker 日志里查 `add_pair` 成功事件。探针发生在训练开始前，不能算训练调用。工具不触发时检查工具 schema、聊天模板、Hermes 解析格式、模型是否按指令调用和输出长度。
2. 检查 rollout 记录。找出请求、工具结果和最后的 `#### 68` 这类格式。脚本用 `reward.preset=gsm8k` 复用最终数字评分规则，题目来源是合成数据。答对加法并不能证明调用了工具。此实验要另外统计真实调用成功率和超时数。
3. 检查每题两份记录的分组、掩码和有效更新。若一组全对或全错，居中信号可能为 0。即使训练走完了也不能直接宣称学到了东西。若工具失败，先隔离异常轨迹、排查环境再做性能对照。
4. 若显存不足，记录峰值与发生阶段。降低微批、长度或推理显存预留后重新建立基线。不要拿换过工作量的运行直接比较。

## 5. 检查这次运行留下的文件

正常结束时脚本会自动验收。想复查某次运行，把第一行换成刚才复制的目录，再运行以下命令。

```bash
RUN=/path/to/pairs-baseline-xxxxxxxx
bash "$LAB/run_pairs.sh" audit "$RUN"
head -n 2 "$RUN/rollout/1.jsonl"
cat "$RUN/model/latest_checkpointed_iteration.txt"
```

- **先看题号。** `rollout/1.jsonl` 的每一行是一条尝试。找同一题的两个 `uid`，后缀应为 `_0_0` 和 `_1_0`。一行重复而另一行缺失，即使总数还是 16，验收也会停下。查[写入文件的代码](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/v1/trainer_base.py#L1319-L1423)了解 `input`、`output`、`score` 和 `gts`（标准答案）。这里的轨迹编号不能代替工具调用编号。
- **再看更新。** `training.log` 每步应带 `timing_s/update_actor`。脚本还统计 48 组中有几组的两份答案得分不同。若一组都没有，优先查测试难度、评分规则和工具执行情况。计时只能证明记录了更新阶段，不能证明策略得到改进。
- **再看能否恢复。** 进度文件应写着 `6`。`model/global_step_6/data.pt` 存数据读取位置，`actor/` 下两张卡各有模型、优化器和额外状态的分片。脚本只检查文件存在且非空，未加载分片。要验证真的能续跑，还得用可信的本次存档另开恢复实验，检查下一批题目和模型状态。
- **最后看新题。** `validation/6.jsonl` 单独记 16 条验证结果。不能把它们算进训练吞吐。只有结束时的一次验证，还不足以证明模型比初始时更强。

验收失败时保留整个目录。先定位报错的文件和行号，再查最近的完整提交。缺失判分不能填零，重复行不能拿来补数。

## 6. 采集时间线，提出一个能证伪的假设

```bash
bash "$LAB/run_pairs.sh" profile
find /tmp/ray/session_latest/logs/nsight \
  -name '*.nsys-rep'
```

按 [verl 的采集说明](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/docs/perf/nsight_profiling.md)，脚本只请求第 2 步和 Actor 的 rank 0，先限制采集成本。选本次运行时间和 PID 对应的文件，执行 `nsys stats 文件名.nsys-rep`。该文件不能说明所有推理副本都在忙，结合其他 rank、Ray 时间线与工具事件核验。没有报告时检查 nsys 是否对 Ray worker 可见、捕获区间是否结束以及当前会话目录。

**假设**　若长提示持续挤占解码，缩小每次调度的词元预算可能减少解码等待。若主要在等容器启动，这个改动预计帮助不大。先看时间线决定是否值得测试。

```bash
bash "$LAB/run_pairs.sh" variant
```

这个对照把 `max_num_batched_tokens` 从 8192 改为 4096。短加法题可能根本到不了限制。观察不到收益也要保留原始记录。重复基线和改动各至少三次，保存每次报告。只用未采集的运行计时。

**怎么和网页里的算式对上？** 排除预热的第 1 步和存档的第 6 步，脚本将第 2 至 5 步的 `timing_s/step` 相加。用这四步的 64 条尝试除以总秒数。分别取三轮基线和三轮改动的总秒数中位数再比较。例如 10 秒变为 8 秒，对应 6.4 条/秒变为 8 条/秒，提升 25%。这是演算数字，真机结果请填入下表。

这里数的是编号和分数齐全的训练尝试。即使模型没调用工具也可能生成正确答案，还要对照工具记录检查质量。单独计算有效训练词元吞吐时，需要采集模型生成位置的掩码，不能直接把 [perf/throughput](https://github.com/verl-project/verl/blob/c147f560992eda47e4b599f20d536b63c51d23a4/verl/trainer/ppo/metric_utils.py#L659-L690) 当作本表的有效词元数。

| 比较项 | 基线 | 改动 |
| --- | --- | --- |
| 每批调度词元上限 | 8192 | 4096 |
| 第 2 至 5 步总秒数中位数 | 待测 | 待测 |
| 完整训练尝试 / 秒 | 待测 | 待测 |
| 有效训练词元 / 墙钟秒 | 待测 | 待测 |
| 工具成功率、最终正确率、截断率 | 待测 | 待测 |
| 峰值显存、整步中位数、最慢请求 | 待测 | 待测 |

把速度提升算成 `(新吞吐 / 旧吞吐 − 1) × 100%`。对照模型、镜像摘要、题目顺序、并发、版本与失败数。若质量下降、OOM 或不同次运行的波动大于改进，撤回这项改动。六步只适合验证流程，稳态性能需要扩大样本和步数。

回到[实战项目](/projects/verl/)或[工程进阶](/infra/)，用一张时间线和一份对照表说明你保留或撤回这个改动的理由。
