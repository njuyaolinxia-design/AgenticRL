"""问道 AI Infra · 用 CPU 训练一个跟随工具答案的小策略。Python 3.10+ 标准库。

python3 verl_project.py --out ./pairs-cpu
python3 verl_project.py --out ./half --stop-after 3
python3 verl_project.py --out ./continued --resume ./half/checkpoint.json

每次指定一个新目录。先看 report.md，再查 events.jsonl。将完整六步的
report.json 导入网页。这里真正训练一个参数，未启动 verl、语言模型或 GPU。
"""
import argparse
import json
import math
import random
import statistics
import time
from pathlib import Path


def pair(index):
    """沿用 prepare_pairs.py 的题目顺序。训练取前 48 题，评估另取 16 题。"""
    return 17 + 3 * index, 51 + (17 * index) % 97


def add_pair(a, b):
    """本地纯函数。多卡版才需要隔离容器。"""
    return a + b


def requests(step):
    # 同题两次尝试，各有独立请求号。键的四段是请求号、轮次、工具序号、重试序号。
    prefix = "" if step == 1 else f"S{step}"
    return {f"{prefix}{chr(65 + i)}:2:0:1": pair(8 * (step - 1) + i // 2)
            for i in range(16)}


def reconcile(expected, rows, archive):
    """只接受同一编号的相同回执。缺失时查执行端原件，绝不臆造 0 分。"""
    seen, duplicate = {}, set()
    for key, value in rows:
        if key not in expected or type(value) is not int:
            raise ValueError(f"未知编号或返回值无效 {key}")
        if key in seen:
            if seen[key] != value:
                raise ValueError(f"回执冲突，暂停更新 {key}")
            duplicate.add(key)
        seen[key] = value
    missing = sorted(set(expected) - seen.keys())
    audit = dict(expected=len(expected), received=len(rows), unique=len(seen),
                 missing=missing, duplicate=sorted(duplicate))
    for key in missing:
        if type(archive.get(key)) is not int:
            raise ValueError(f"找不到原始回执，暂停更新 {key}")
        seen[key] = archive[key]
    audit["recovered"] = len(seen)
    return seen, audit


def probability(z):
    return 1 / (1 + math.exp(-z))


def answer(value, p, rng):
    # 两个动作。1 表示照抄工具结果，0 表示故意多报 1。
    copy = int(rng.random() < p)
    return copy, f"#### {value if copy else value + 1}"


def advantages(scores):
    # 对照 verl c147f56 的 compute_grpo_outcome_advantage。
    # 同一道题的两份答案减去均分，再除以样本标准差加一个小数。
    avg = statistics.mean(scores)
    scale = statistics.stdev(scores) + 1e-6
    return [(value - avg) / scale for value in scores]


def train_step(step, z, log):
    tasks = requests(step)
    archive = {}
    for key, (a, b) in tasks.items():
        log("dispatch", key=key, a=a, b=b)
        archive[key] = add_pair(a, b)

    # 第一步故意让 B 回信丢失、A 重复，再逆序送达。数行数看不出故障。
    rows = list(archive.items())
    if step == 1:
        rows[1] = rows[0]
    rows.reverse()
    for key, value in rows:
        log("returned", key=key, value=value)
    results, audit = reconcile(tasks, rows, archive)
    for key in audit["missing"]:
        log("recovered", key=key, value=results[key])
    log("audit", **audit)

    # 第 t 步只使用种子 t。断点恢复时不依赖前几步消耗了几个随机数。
    rng = random.Random(step)
    p = probability(z)
    keys = list(tasks)
    gradient = correct = signal_groups = 0
    for j in range(0, len(keys), 2):
        group = keys[j:j+2]
        choices = [answer(results[key], p, rng) for key in group]
        target = f"#### {sum(tasks[group[0]])}"
        scores = [int(output == target) for _, output in choices]
        correct += sum(scores)
        signal_groups += int(scores[0] != scores[1])
        for key, (copy, output), score, adv in zip(group, choices, scores, advantages(scores)):
            # 只学最后这个动作。对 z 求对数概率的导数就是 copy - p。
            # 每批按采样策略只更新一次，省去多轮裁剪和参考模型的 KL 项。
            gradient += adv * (copy - p) / len(keys)
            log("answer", key=key, output=output, score=score, advantage=adv)
    z += 2 * gradient
    summary = dict(step=step, before=p, after=probability(z), gradient=gradient,
                   correct=correct, signal_groups=signal_groups)
    log("updated", **summary)
    return z, summary, audit


def evaluate(p):
    rng = random.Random(42)
    hits = 0
    for index in range(1000, 1016):
        a, b = pair(index)
        _, output = answer(add_pair(a, b), p, rng)
        hits += int(output == f"#### {a+b}")
    return hits


def scan(keys, rows):
    return [next(v for k, v in rows if k == key) for key in keys]


def indexed(keys, rows):
    table = dict(rows)
    return [table[key] for key in keys]


def benchmark():
    """只比较已核对过的唯一回执怎样还原到请求顺序，计入每批建表开销。"""
    tasks = requests(1)
    rows = list(reversed([(k, add_pair(*args)) for k, args in tasks.items()]))
    if scan(tasks, rows) != indexed(tasks, rows):
        raise ValueError("两种实现的输出不一致，停止计时")
    samples = {"scan": [], "indexed": []}
    repeat = 2000
    # 两个实现各预热一次后，交替先后顺序。每次完整处理一批。
    for trial in range(6):
        methods = (scan, indexed)
        for method in (methods[::-1] if trial % 2 else methods):
            start = time.perf_counter_ns()
            for _ in range(repeat):
                method(tasks, rows)
            samples[method.__name__].append((time.perf_counter_ns() - start) / repeat / 1000)
    return dict(unit="us/batch", repeats=repeat, batch=len(tasks), samples=samples,
                median={k: statistics.median(v) for k, v in samples.items()})


def save(path, data):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n",
                    encoding="utf-8")
    temp.replace(path)


def restore(path):
    if not path:
        return 0.0, [], None
    data = json.loads(path.read_text(encoding="utf-8"))
    error = ValueError("存档不完整，请从本实验的 checkpoint.json 恢复")
    if not isinstance(data, dict) or data.get("schema") != "shanhe.pairs.checkpoint.v1":
        raise error
    history = data.get("history")
    if not isinstance(history, list) or not 1 <= len(history) <= 6:
        raise error
    incident = data.get("incident")
    # 故障注入是本实验的固定输入。拒绝其它练习的记录或残缺的首批摘要。
    if incident != dict(expected=16, received=16, unique=15, duplicate=["A:2:0:1"],
                        missing=["B:2:0:1"], recovered=16):
        raise error
    # 只核对每一步的摘要。无需重发工具请求或重新采样。
    z = 0.0
    for step, row in enumerate(history, 1):
        if not isinstance(row, dict) or row.get("step") != step:
            raise error
        for name in ("gradient", "before", "after", "signal_groups", "correct"):
            value = row.get(name)
            if type(value) not in (int, float) or not math.isfinite(value):
                raise error
        n, hits = row["signal_groups"], row["correct"]
        if type(n) is not int or type(hits) is not int or not 0 <= n <= min(hits, 16 - hits):
            raise error
        if (hits - n) % 2 or not math.isclose(row["before"], probability(z)):
            raise error
        if not math.isclose(row["gradient"], n * advantages([1, 0])[0] / 16):
            raise error
        z += 2 * row["gradient"]
        if not math.isclose(row["after"], probability(z)):
            raise error
    if data.get("z") != z:
        raise error
    return z, history, incident


def write_report(out, history, incident, timing):
    p = history[-1]["after"]
    evaluation = dict(total=16, before=evaluate(.5), after=evaluate(p))
    report = dict(schema="shanhe.pairs.v1", steps=len(history), attempts=len(history)*16,
                  history=history, probability=p, evaluation=evaluation, incident=incident)
    save(out / "report.json", report)
    save(out / "benchmark.json", timing)
    lines = [
        "# 问道 AI Infra · CPU 加法助手", "",
        "每次尝试调用一次加法工具。模型只学最后一步该照抄结果还是多报 1。",
        "本次没有运行 verl 或大模型。训练与评估固定随机种子。", "",
        "## 第一批回信", "",
        f"应收 16 份，收到 {incident['received']} 行，只有 {incident['unique']} 个不同编号。",
        f"重复 {incident['duplicate']}，缺失 {incident['missing']}。按编号查原件后共 {incident['recovered']} 份。", "",
        "## 训练记录", "",
        "每步 8 道题，每题 2 份答案。两份得分不同时，才计作一组有效的学习信号。", "",
        "|步|正确份数|有信号的组|平均梯度|照抄概率|",
        "|---|---|---|---|---|",
    ]
    for row in history:
        lines.append(f"|{row['step']}|{row['correct']}/16|{row['signal_groups']}/8|"
                     f"{row['gradient']:.6f}|{row['before']:.2%} → {row['after']:.2%}|")
    med = timing["median"]
    lines.extend([
        "", f"共 {report['attempts']} 次尝试。照抄概率从 50.00% 变为 {p:.2%}。",
        f"另取 16 道题，沿用同一串随机数。训练前答对 {evaluation['before']} 道，"
        f"训练后答对 {evaluation['after']} 道。这个小样本只能演示策略变化。",
        "", "## 回执查找用时", "",
        "对同一批 16 份已核对的回执做乱序查找。两版输出相同，建表时间计入新版。",
        f"每轮 {timing['repeats']} 批，六轮取中位数。逐个扫描每批 {med['scan']:.3f} 微秒，"
        f"建立索引每批 {med['indexed']:.3f} 微秒。",
        "原始计时见 benchmark.json。仅测本机 CPU 的查找环节，不能推断整轮训练或 GPU 提速。",
        "", "events.jsonl 只记录本次进程的新步骤。若从存档续跑，前几步日志留在原目录。"
    ])
    (out / "report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return report


def run(out, stop_after=6, resume=None):
    z, history, incident = restore(resume)
    if not len(history) < stop_after <= 6:
        raise ValueError("目标步数应超过已完成步数，且最多为 6 步")
    out.mkdir(parents=True, exist_ok=False)
    print("CPU 小策略训练 · 17 + 51 =", add_pair(17, 51))
    with (out / "events.jsonl").open("x", encoding="utf-8") as stream:
        for step in range(len(history) + 1, stop_after + 1):
            def log(event, **fields):
                item = {"event": event, "step": step, **fields}
                stream.write(json.dumps(item, ensure_ascii=False) + "\n")

            z, row, audit = train_step(step, z, log)
            if step == 1:
                incident = audit
                print("回信 16 行，唯一编号", audit["unique"], "重复", audit["duplicate"],
                      "缺失", audit["missing"], "补齐后", audit["recovered"])
            history.append(row)
            stream.flush()
            save(out / "checkpoint.json", dict(schema="shanhe.pairs.checkpoint.v1",
                                                z=z, history=history, incident=incident))
            print(f"第 {step} 步  答对 {row['correct']}/16  有信号 {row['signal_groups']}/8  "
                  f"照抄概率 {row['before']:.2%} → {row['after']:.2%}")

    timing = benchmark()
    report = write_report(out, history, incident, timing)
    evaluation = report["evaluation"]
    print(f"留出题  {evaluation['before']}/16 → {evaluation['after']}/16")
    print(f"本机回执查找中位数（微秒/批） 扫描 {timing['median']['scan']:.3f}  "
          f"索引 {timing['median']['indexed']:.3f}")
    print("查看", out / "report.md")
    if stop_after == 6:
        print("导入网页", out / "report.json")
    else:
        print("继续训练时使用 --resume", out / "checkpoint.json")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--out", type=Path, required=True, help="本次输出的新目录")
    parser.add_argument("--stop-after", type=int, default=6, choices=range(1, 7), help="到第几步暂停")
    parser.add_argument("--resume", type=Path, help="上次的 checkpoint.json")
    args = parser.parse_args()
    try:
        run(args.out, args.stop_after, args.resume)
    except FileExistsError:
        parser.error("目录已存在，请另选新目录以保留原始实验")
    except (ValueError, OSError, OverflowError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
