# 可靠性验证记录

[问道 AI Infra · 在线恢复实验](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/labs/verl-reissue/) · [返回导读](RELIABILITY.md) · [源码版本](../labs/frameworks.lock.json)

2026-12-21 在 macOS 上使用 Python 3.14.5 验证了以下用例。

| 范围 | 通过 | 实际覆盖 |
|---|---:|---|
| [本地 verl 对照](../labs/compare_verl_recovery.py) | 3 | 4 条会话共 16 种完成组合、重复恢复、缺标记、已结束的 prompt。实际执行本地重发方法，模拟队列、字段赋值和分发。 |
| [Uni-Agent 启动清理](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/tests/uni_agent/sandbox/test_startup_cleanup.py) 和 [exec 分类](https://github.com/verl-project/uni-agent/blob/e7e5ddf276a1df761e62083d4686581669c9e12a/tests/uni_agent/sandbox/test_exec_error_policy.py) | 10 | 启动失败、二次取消、清理超时、执行错误分类。仅选取无需外部沙箱的用例，另有 27 个未选。 |
| [AReaL 检查点指针](https://github.com/areal-project/AReaL/blob/0d9916e5d8ea43917793aec2e192a679d79e243f/tests/test_checkpoint_pointer.py) | 10 | 临时目录中测试新代未发布、旧代清理、错误的指针和引擎集合不匹配等。绕过训练栈的包初始化，直接加载原版 utils。 |
| [Agent Lightning 服务接口](https://github.com/microsoft/agent-lightning/blob/3c7741de4d2e5cc67878c28ac2b1f9729bd2b739/tests/server/test_endpoints.py) | 33 | FastAPI TestClient 在进程内检查入队幂等、状态、事件去重、超时配置和代理错误。上游请求使用测试替身。 |
| [Belayer 容器快照流程](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/tests/test_swe_exec_full_checkpoint.py) 和 [一致性校验](https://github.com/Zhou-jiecheng/Belayer/blob/9102256a10741f74727b3e9e6e5826a11295a72c/swe-rl/tests/test_validate_swe_checkpoint_correctness.py) | 5 + 9 | 用模拟容器接口核对状态流转、快照保存失败后的处理，以及文件副作用检测逻辑。 |

共 67 个上游用例和 3 个本地用例通过。未运行多机、GPU、实际 Ray/TransferQueue、真实 Docker/CRIU 恢复或完整 RL 训练。其他源码与测试链接用于定位实现。通过这些检查不能推断整个仓库测试全绿，或推算真实集群的恢复时延。

## 准备源码

在项目根目录运行 `python3 labs/fetch_sources.py --all`，然后用 `python3 labs/fetch_sources.py --all --check` 核对提交。仅运行 verl 对照实验时，可以只执行 `python3 labs/fetch_sources.py`。

## 无需安装依赖的部分

在项目根目录用 Bash 执行。对照脚本核对三个源文件的 SHA-256，提取两版 `_reissue_inflight_prompts`、主线 `_pack_finished_sessions` 及其键协议。数据载荷使用普通 Python 值，不覆盖张量重排和真实队列持久化。

```bash
python3 -B labs/compare_verl_recovery.py
python3 -IB frameworks/Belayer/swe-rl/tests/test_validate_swe_checkpoint_correctness.py
python3 -IB frameworks/Belayer/swe-rl/tests/test_swe_exec_full_checkpoint.py
```

Belayer 用例有意模拟快照持久化异常，会打印 `snapshot persist failed after source stopped` 堆栈。最后应显示 `OK`。

## 在临时环境复现其他三个项目

以下命令在完整拉取源码后的项目根目录执行，安装的只是选定测试用到的依赖。命令中的 `--noconftest` 跳过训练环境初始化。AReaL 使用临时的空顶层包并链接到原始 `areal/utils`，避免导入分布式运行时。Agent Lightning 保留自己的服务测试 fixtures。

```bash
set -e
BASE="$PWD/frameworks"
WORK="$(mktemp -d)"
python3 -m venv "$WORK/env"
PY="$WORK/env/bin/python"
"$PY" -m pip install pytest==9.2.0 pytest-asyncio==1.5.0 pydantic==2.14.4 colorlog==6.12.0 \
    fastapi==0.168.3 httpx==0.29.0 omegaconf==2.3.0 structlog==26.1.0
(
    cd "$WORK"
    mkdir areal
    touch areal/__init__.py
    ln -s "$BASE/AReaL/areal/utils" areal/utils
    "$PY" -B -m pytest --import-mode=importlib --noconftest -q -p no:asyncio -p no:cacheprovider \
        -c /dev/null "$BASE/AReaL/tests/test_checkpoint_pointer.py"
    PYTHONPATH="$BASE/uni-agent" "$PY" -B -m pytest --noconftest -q -p no:cacheprovider \
        -c "$BASE/uni-agent/pyproject.toml" \
        "$BASE/uni-agent/tests/uni_agent/sandbox/test_startup_cleanup.py" \
        "$BASE/uni-agent/tests/uni_agent/sandbox/test_exec_error_policy.py" \
        -k 'test_failed_start or test_cancelled_start or test_non_timeout_error or test_timeout_wins or test_timeout_becomes or test_success_passes or test_is_timeout_error_override'
)
(
    cd "$BASE/agent-lightning"
    "$PY" -B -m pytest -p no:cacheprovider -p no:asyncio -q -c /dev/null tests/server/test_endpoints.py
)
```

本次运行出现 pytest-asyncio 默认事件循环作用域和 Starlette TestClient 依赖的弃用提醒，未影响用例结果。临时环境仅用于 CPU 单元测试。
