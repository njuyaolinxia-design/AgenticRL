"""问道 AI Infra · 用 CPU 教小船选路。Python 3.10+，只用标准库。

python3 boat.py
python3 boat.py --inspect run/events.jsonl
python3 boat.py --resume run/checkpoint.json --out continued
"""
import argparse
import json
import math
import random
import statistics
import time
from collections import namedtuple
from pathlib import Path

SEED, EVAL_SEED = 42, 314159
STEPS, BATCH, SAVE_AT, TESTS = 8, 16, 4, 256
SCENES = ("礁石", "开阔")
ACTIONS = ("直行", "绕行")


# 第一步。每个场景各有一个参数 z。它越大，小船越倾向于绕行。
def probability(z):
    return 1 / (1 + math.exp(-z))


def reward(scene, action):
    goal = "绕行" if scene == "礁石" else "直行"
    return 1 if action == goal else -1


def fresh(version, expected):
    return version == expected


def gradient(action, p, score):
    # 绕行记作 1，直行记作 0。对数概率的导数是「实际动作 − 绕行概率」。
    return score * (int(action == "绕行") - p)


Rules = namedtuple("Rules", "reward fresh gradient")
REFERENCE = Rules(reward, fresh, gradient)


def choose(scene, weights, rng):
    p = probability(weights[scene])
    return "绕行" if rng.random() < p else "直行"


def evaluate(weights):
    # 评估的船和训练的船各用自己的随机数。更新前后使用同一份考卷。
    rng = random.Random(EVAL_SEED)
    hits = 0
    for i in range(TESTS):
        scene = SCENES[i % 2]
        hits += reward(scene, choose(scene, weights, rng)) == 1
    return hits


# 第二步。采样、判分分开运行，模拟训练系统中的两项服务。
def ticket(step, i):
    return f"B{step:02}-{i + 1:02}"


def sample(step, version, weights):
    rng = random.Random(SEED + step)
    tasks = []
    for i in range(BATCH):
        scene = SCENES[i % 2]
        action = choose(scene, weights, rng)
        tasks.append(dict(id=ticket(step, i), version=version, scene=scene, action=action))
    return tasks


def judge(tasks, rules, packet_size):
    """每个包做一次请求和一次回执的 JSON 编解码。没有网络传输。"""
    result = []
    for start in range(0, len(tasks), packet_size):
        packet = tasks[start:start + packet_size]
        received = json.loads(json.dumps(packet))
        for row in received:
            row["reward"] = rules.reward(row["scene"], row["action"])
        result.extend(json.loads(json.dumps(received)))
    return result


# 第三步。核对编号与实际作答版本，再把完整一批交给训练器。
def audit(rows, step, rules=REFERENCE):
    expected = {ticket(step, i) for i in range(BATCH)}
    seen, duplicate, stale = {}, set(), set()
    for row in rows:
        key = row["id"]
        if key not in expected or type(row["version"]) is not int:
            raise ValueError(f"编号或版本不合法 {key}")
        if key in seen:
            if seen[key] != row:
                raise ValueError(f"同号回执冲突，停止更新 {key}")
            duplicate.add(key)
        seen[key] = row
        if not rules.fresh(row["version"], step - 1):
            stale.add(key)
    issues = dict(duplicate=sorted(duplicate), missing=sorted(expected - seen.keys()),
                  stale=sorted(stale))
    return seen, issues


def diagnose(step, rows, seen, issues):
    print(f"第 {step} 批应收 v{step-1}，收到 {len(rows)} 行，{len(seen)} 个不同编号")
    print(" · ".join(label + " " + ("、".join(issues[key]) or "无")
                     for key, label in [("duplicate", "重复"), ("missing", "缺失"), ("stale", "过期")]))


def reconcile(rows, step, archive, rules):
    seen, issues = audit(rows, step, rules)
    if any(issues.values()):
        diagnose(step, rows, seen, issues)
    for key in issues["missing"] + issues["stale"]:
        if key not in archive or archive[key]["version"] != step - 1:
            raise ValueError(f"找不到同版本原件，暂停更新 {key}")
        seen[key] = archive[key]
    for key in seen:
        if seen[key] != archive.get(key):
            raise ValueError(f"内容与原件不符，停止更新 {key}")
    # 每个编号只交一次。固定顺序，避免浮点加法次序改变。
    return [seen[ticket(step, i)] for i in range(BATCH)], issues


# 第四步。整批按旧模型计算梯度，最后一次更新两个参数。
def update(weights, batch, rules):
    totals = dict.fromkeys(SCENES, 0.0)
    for row in batch:
        scene = row["scene"]
        p = probability(weights[scene])
        totals[scene] += rules.gradient(row["action"], p, row["reward"])
    return {s: weights[s] + totals[s] / len(batch) for s in SCENES}


def initial():
    return dict(schema="wendao.boat.checkpoint.v1", seed=SEED, version=0,
                weights=dict.fromkeys(SCENES, 0.0), accepted=[], faults={})


def train(state, end, rules, log, inject=False):
    """仅在整批提交后保存。第 k 批使用独立种子，恢复不依赖全局随机数。"""
    previous = None
    for step in range(state["version"] + 1, end + 1):
        version, weights = state["version"], state["weights"]
        tasks = sample(step, version, weights)
        rows = judge(tasks, rules, BATCH)
        archive = {row["id"]: row.copy() for row in rows}
        if inject and step == 3:
            # 第 2 份丢失，第 1 份重复。另一个旧副本用 v1 回答了第 3 份。
            rows[1] = rows[0].copy()
            old = sample(step, version - 1, previous)
            rows[2] = judge(old[2:3], rules, 1)[0]
        for row in rows:
            log("received", step, **row)
        batch, issues = reconcile(rows, step, archive, rules)
        if any(issues.values()):
            state["faults"] = {key: ",".join(ids) for key, ids in issues.items()}
            log("audit", step, **issues)
            for key in issues["missing"] + issues["stale"]:
                log("restored", step, **archive[key])
        previous = weights
        state["weights"] = update(weights, batch, rules)
        state["accepted"].extend(batch)
        state["version"] = step
        hits = sum(row["reward"] == 1 for row in batch)
        log("updated", step, version=step, hits=hits, weights=state["weights"],
            accepted=len(state["accepted"]))


# 第五步。一次只改变打包数量。以完整 128 条计时，不把预热计入结果。
def benchmark(accepted):
    tasks = [{k: v for k, v in row.items() if k != "reward"} for row in accepted]
    sizes = (1, BATCH)
    for size in sizes:
        if judge(tasks, REFERENCE, size) != accepted:
            raise ValueError("两种打包方式与训练记录不一致，停止比较")
    samples = {size: [] for size in sizes}
    repeats = 30
    for trial in range(3):
        for size in (sizes if trial % 2 == 0 else sizes[::-1]):
            start = time.perf_counter_ns()
            for _ in range(repeats):
                judge(tasks, REFERENCE, size)
            elapsed = (time.perf_counter_ns() - start) / 1_000_000 / repeats
            samples[size].append(elapsed)
    return dict(count=len(tasks), same_result=True, repeats=repeats,
                baseline_ms=samples[1], optimized_ms=samples[BATCH])


def write_json(path, data):
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False) + "\n",
                         encoding="utf-8")
    temporary.replace(path)


def inspect(path):
    with path.open(encoding="utf-8") as f:
        events = [json.loads(line) for line in f if line.strip()]
    rows = [row for row in events if row["event"] == "received" and row["step"] == 3]
    if not rows:
        raise ValueError("未找到第 3 批。请使用从头运行得到的 events.jsonl")
    seen, issues = audit(rows, 3)
    diagnose(3, rows, seen, issues)


def run(out, *, resume=None, rules=REFERENCE):
    if out.exists():
        raise ValueError("输出目录已存在，请用 --out 指定新目录")
    # 独立跑一条无故障基线，作为可重算的答案。真实大集群不会每次重跑基线。
    baseline = initial()
    before = evaluate(baseline["weights"])
    quiet = lambda *args, **kwargs: None
    train(baseline, SAVE_AT, REFERENCE, quiet)
    state = initial()
    if resume:
        state = json.loads(resume.read_text(encoding="utf-8"))
        if not isinstance(state, dict) or state.get("version") != SAVE_AT:
            raise ValueError("请使用第 4 批完成时写下的 checkpoint.json")
    out.mkdir(parents=True)
    with (out / "events.jsonl").open("w", encoding="utf-8") as stream:
        def log(event, step, **fields):
            entry = dict(event=event, step=step, **fields)
            print(json.dumps(entry, ensure_ascii=False), file=stream)
            if event == "updated":
                print(f"第 {step} 批  命中 {fields['hits']:2}/{BATCH}  更新至 v{step}")

        if not resume:
            train(state, SAVE_AT, rules, log, inject=True)
        expected = dict(duplicate="B03-01", missing="B03-02", stale="B03-03")
        if state != dict(baseline, faults=expected):
            raise ValueError("前 4 批修复后与参考记录不符，请核查回执和参数")
        if not resume:
            resume = out / "checkpoint.json"
            write_json(resume, state)
            state = json.loads(resume.read_text(encoding="utf-8"))
        print("已从 v4 存档读回 64 条记录，下一批是 B05")
        train(state, STEPS, rules, log)
    train(baseline, STEPS, REFERENCE, quiet)
    if state != dict(baseline, faults=expected):
        raise ValueError("续训与不中断基线不一致，请检查重复更新或随机种子")
    after = evaluate(state["weights"])
    timing = benchmark(state["accepted"])
    report = dict(schema="wendao.boat.v1", seed=SEED, steps=STEPS, batch=BATCH,
                  version=state["version"], accepted=len(state["accepted"]),
                  eval_size=TESTS, before=before, after=after, faults=state["faults"],
                  repaired=True, resume_equal=True, benchmark=timing,
                  exercise_passed=rules is not REFERENCE)
    write_json(out / "report.json", report)
    print(f"与无故障基线一致。独立评估命中 {before}/{TESTS} → {after}/{TESTS}")
    for key, label in [("baseline_ms", "逐条"), ("optimized_ms", "每包 16 条")]:
        print(f"{label}判分往返中位数 {statistics.median(timing[key]):.3f} 毫秒 / 128 条")
    print("网页导入", out / "report.json")
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("run"), help="新的输出目录")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--inspect", type=Path, help="从 events.jsonl 诊断第 3 批")
    mode.add_argument("--resume", type=Path, help="从 v4 存档继续")
    args = parser.parse_args()
    try:
        if args.inspect:
            inspect(args.inspect)
        else:
            run(args.out, resume=args.resume)
    except (OSError, ValueError, TypeError, KeyError) as exc:
        parser.error(str(exc))
