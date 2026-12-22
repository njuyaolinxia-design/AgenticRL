---
id: intro
title: "Laminar · 推理副本重启了，什么时候才能重新接单？"
sidebar_label: "Laminar 入门"
description: "对照 Laminar 的故障隔离、重建与版本检查，模拟最低版本和精确版本两种要求，从上游用例推算中断续写的剩余预算。"
---

两台机器都能生成答案。甲刚刚断线重启，报告自己加载了第 9 版模型。新请求要求第 8 版，能把请求交给甲吗？

要先读清“第 8 版”是**至少第 8 版**，还是**只能第 8 版**。接着才是健康情况和流量分配。本节跟读 Laminar 提交 `35032606` 的独立推理副本恢复逻辑，用普通电脑验证版本判据。

## 1. 路由器怎样重新相信一个副本？

提供同一类模型生成服务的实例叫副本。负责把请求交给具体副本的组件叫路由器。打开[副本生命周期代码](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/multi_version_rollout/lifecycle.py#L34-L84)，依次找三个动作。

| 动作 | 在哪里看 | 需要的证据 |
| --- | --- | --- |
| 隔离 | `begin_dead_server_recovery` | 快照里的后端健康状态为 `unavailable`，进入恢复流程 |
| 重建 | `server.restart.remote` | 恢复引擎，加载权重，检查替换后的服务 |
| 重新开放 | `router.finish_recovery.remote` | 返回版本符合约束，并拿到新服务的句柄 |

句柄就是程序用来找到并调用新服务的对象。恢复函数会先核对版本，再把新句柄交给路由器。下面摘自第 56 至 58 行。

```python
version = await server.restart.remote(**restart_kwargs)
if type(version) is not int or (version != wait_for_version if exact_version else version < wait_for_version):
    raise RuntimeError(f"restarted engine {server_id!r} returned invalid weight version {version!r}")
```

## 2. 把一行判断拆开，亲手测四种返回值

用 macOS、Linux 或 WSL 终端运行。下面用等价的正向条件拆开上面的拒绝逻辑，省去 Ray 的远程调用。

```bash
python3 - <<'PY'
def permitted(version, exact):
    if type(version) is not int:
        return False
    if exact:
        return version == 8
    return version >= 8

for v in (7, 8, 9, "8"):
    print(repr(v), permitted(v, False), permitted(v, True))
PY
```

第二列允许更高版本，第三列要求完全一致。最后一行刻意传入了字符串。

```text
7 False False
8 True True
9 True False
'8' False False
```

这一步只检查恢复调用返回的版本。实际运行还要核验权重来自哪个检查点、健康检查是否通过、路由更新是否成功。版本标签本身无法证明每个张量都正确。

## 3. 版本通过了，还需要看哪段实现？

转到[控制器的 restart](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/llm_server/controller.py#L217-L249)。读取权重有 Relay 和检查点路径两种情况。使用 Relay 时要先有共享权重存储的元信息。使用模型路径时要确认路径与目标版本对应。函数会直接检查替换后的后端健康状况，再解除本地不可用状态。此版本的这个入口会拒绝训推共置引擎的恢复。

再看[重建失败测试](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/tests/test_multi_version_rollout_manager_on_cpu.py#L565-L578)。测试让旧 GPU 工作进程仍然存活，导致重建抛错。最后断言路由器没有收到恢复完成的调用，失败指标加一。遇到这种情况，不能仅凭进程重新出现就恢复流量。

## 4. 一条回答写到一半，怎样续写？

看[客户端用例](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/tests/test_laminar_llm_server_client_on_cpu.py#L407-L459)。原题的词元编号为 `[1]`，最多再生成 8 个词元。第一次已收到 `[10, 11]`，随后生成被中断。第二次遇到引擎故障，第三次才返回 `[12]`。

<details>
<summary>第二次和第三次分别送入什么输入？还有几个生成名额？</summary>

两次都送入 `[1, 10, 11]`。最多还能生成 6 个词元。第二次没有收到新片段，不能再扣一次名额。测试预期拼出的回答是 `[10, 11, 12]`，对应三个对数概率，三次申请的请求位置也要释放三次。

</details>

沿着[客户端循环](https://github.com/verl-project/laminar/blob/350326063e87175cbdea05ec96534142f4e0798c/src/laminar/llm_server_client.py#L289-L334)找 `generated_ids`。能接续的是客户端已经拿到的部分，掉线前只留在引擎内部的文字未必可用。这里读的是使用模拟服务的测试，本站没有重启真实 GPU 引擎。

下一步去[系统实战第五节](/systems/5/)，给两台副本各画一条加载时间线，再决定一条要求精确版本的请求能发给谁。
