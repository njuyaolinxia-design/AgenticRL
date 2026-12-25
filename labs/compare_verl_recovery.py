"""用本地两版 verl 的恢复方法比较重发粒度。仅用 Python 3.10+ 标准库。

模拟已加载的 TransferQueue、分发器和非张量字段。不会读写训练断点，
也不启动 Ray。源码变更时停止，避免在未核对的版本上继续执行。
"""

import ast
import hashlib
import logging
import unittest
from collections import defaultdict
from itertools import combinations
from pathlib import Path
from types import SimpleNamespace


ROOT = Path(__file__).resolve().parent.parent / "frameworks"
OLD = "uni-agent/verl/verl/trainer/ppo/v1/trainer_base.py"
NEW = "verl/verl/trainer/ppo/v1/streaming_dataloader.py"
SCHEMA = "verl/verl/trainer/ppo/v1/tq_schema.py"
SHA256 = {
    OLD: "dd30c1228fac77e2adbf0866d1cdf6f484eac7b43106fb1d79591a17079a1139",
    NEW: "ff651a29f236052346102545def3b702273c37a56f8644e948b213511eb5458b",
    SCHEMA: "0940a334e4754090f5b114ecf231c70c2b43a457ae0dc507fc5d028ea0ca50eb",
}


def source_tree(name):
    source = ROOT / name
    if not source.is_file():
        raise SystemExit(f"未找到 frameworks/{name}，请在项目根目录运行 python3 labs/fetch_sources.py")
    data = source.read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA256[name]:
        raise RuntimeError(f"{name} 已变化，请对照 labs/frameworks.lock.json 核实版本")
    return ast.parse(data, filename=name)


def recovery_class(name, class_name):
    # 只提取已核对的方法，跳过第三方包导入、基类、模块初始化和训练逻辑。
    cls = next(node for node in source_tree(name).body
               if isinstance(node, ast.ClassDef) and node.name == class_name)
    selected = {"_reissue_inflight_prompts", "_pack_finished_sessions"}
    methods = [node for node in cls.body if isinstance(node, ast.FunctionDef) and node.name in selected]
    namespace = {
        "logger": logging.getLogger("compare"),
        "defaultdict": defaultdict,
        "tu": SimpleNamespace(assign_non_tensor_data=dict.__setitem__,
                              assign_non_tensor_stack=dict.__setitem__),
    }
    if name == NEW:
        schema = {}
        exec(compile(source_tree(SCHEMA), SCHEMA, "exec"), schema)
        namespace["tq_schema"] = SimpleNamespace(**schema)
    exec(compile(ast.Module(body=methods, type_ignores=[]), name, "exec"), namespace)
    return type(class_name, (), {node.name: namespace[node.name] for node in methods})


class MemoryQueue:
    """只实现单个 train 分区，本例轨迹载荷用字符串代表，session_id 放在标签中。"""

    def __init__(self):
        self.tags = {}
        self.fields = {}

    def kv_list(self, partition_id):
        return {partition_id: self.tags.copy()}

    def kv_batch_put(self, keys, partition_id, tags, fields=None):
        for i, (key, tag) in enumerate(zip(keys, tags, strict=True)):
            self.tags.setdefault(key, {}).update(tag)
            self.fields.setdefault(key, {}).update({k: v[i] for k, v in (fields or {}).items()})

    def kv_batch_get(self, keys, partition_id, select_fields=None):
        names = select_fields or self.fields[keys[0]].keys()
        return {field: [self.fields[key][field] for key in keys] for field in names}

    def kv_exists(self, keys, partition_id):
        return {key: list(self.fields[key]) for key in keys}

    def kv_clear(self, keys, partition_id):
        for key in keys:
            del self.tags[key], self.fields[key]


PINNED = recovery_class(OLD, "PPOTrainer")
MAIN = recovery_class(NEW, "StreamingDataloaderAsync")


def compare(cls, done, *, marked=True, status="running", repeat=1):
    queue = MemoryQueue()
    batches = []
    loader = cls()
    loader.trainer_mode = "separate_async"
    loader.global_steps = 5
    loader.default_rollout_n = 4
    loader.agent_loop_manager = SimpleNamespace(generate_sequences=batches.append)
    loader._reissue_inflight_prompts.__globals__["tq"] = queue
    queue.kv_batch_put(["p"], "train", [{"is_prompt": True, "status": status, "global_steps": 4}],
                       {"uid": ["p"]})
    for sid in range(4):
        if marked and cls is MAIN:
            queue.kv_batch_put([f"p_{sid}"], "train", [
                {"is_session": True, "session_id": sid, "status": "finished" if sid in done else "running"}
            ])
        # 即使半成品已有数据，也只有完成标记才允许复用。
        queue.kv_batch_put([f"p_{sid}_0"], "train", [{"session_id": sid}], {"payload": [sid]})

    for _ in range(repeat):
        batches.clear()
        groups = loader._reissue_inflight_prompts()
        if groups != len(batches):
            raise AssertionError("单组分发次数不符")
    # 旧协议按整个 prompt 分发，不携带覆盖采样数的 __rollout_n__。
    count = batches[0].get("__rollout_n__", [loader.default_rollout_n])[0] if batches else 0
    kept = {key: value["payload"] for key, value in queue.fields.items() if "payload" in value}
    return count, kept, queue.tags["p"]["global_steps"]


class RecoveryTest(unittest.TestCase):
    def test_all_completion_subsets(self):
        for size in range(5):
            for done in combinations(range(4), size):
                with self.subTest(done=done):
                    self.assertEqual(compare(PINNED, done), (4, {}, 5))
                    kept = {f"p_{4-size+i}_0": sid for i, sid in enumerate(done)}
                    expected = (4 - size, kept, 4 if done else 5)
                    self.assertEqual(compare(MAIN, done), expected)
                    self.assertEqual(compare(MAIN, done, repeat=2), expected)

    def test_missing_markers(self):
        self.assertEqual(compare(MAIN, (0, 2), marked=False), (4, {}, 5))

    def test_terminal_prompt(self):
        for cls in (PINNED, MAIN):
            self.assertEqual(compare(cls, (0, 2), status="finished")[0], 0)


if __name__ == "__main__":
    print("同一 running prompt，n=4，已完成原会话 0、2。队列与分发器均为模拟。")
    for label, cls, marked in [("Uni-Agent 固定版", PINNED, False),
                               ("verl 主线，有完成标记", MAIN, True),
                               ("verl 主线，无完成标记", MAIN, False)]:
        count, retained, step = compare(cls, (0, 2), marked=marked)
        print(f"{label} → 重发 {count} 条，保留的轨迹及原会话 {retained}，组版本 {step}", flush=True)
    unittest.main(verbosity=2)
