"""Python 3.9+，仅用标准库。默认演示合成样本。--csv 分析已对齐的一条或多条轨迹。"""
import argparse
import csv
import math
from collections import defaultdict
from statistics import pstdev, stdev


def clipped(ratio, advantage, low=0.2, high=0.2):
    """要最大化的 PPO 策略项，省略价值、KL 和熵项。"""
    bounded = min(max(ratio, 1 - low), 1 + high)
    return min(ratio * advantage, bounded * advantage)


def demo_objectives():
    rewards = [1, 1, 0, 0]
    print(f"std(G)={pstdev(rewards):.6f}  std(G-1)={stdev(rewards):.6f}")
    print(f"PPO(r=1.3): A=+1 -> {clipped(1.3, 1):.2f}  A=-1 -> {clipped(1.3, -1):.2f}")
    print(f"high=0.28, A=+1 -> {clipped(1.3, 1, high=0.28):.2f}")
    # 只比较分母。两份回答的逐词元贡献合计分别为 2 和 4。
    lengths, totals, budget = [2, 8], [2, 4], 10
    per_answer = sum(v / n for v, n in zip(totals, lengths)) / len(lengths)
    per_token = sum(totals) / sum(lengths)
    fixed = sum(totals) / (len(lengths) * budget)
    print(f"answer_mean={per_answer:.3f}  token_mean={per_token:.3f}  fixed={fixed:.3f}")


def read_csv(path):
    groups = defaultdict(list)
    seen = set()
    with open(path, newline="", encoding="utf-8-sig") as source:
        reader = csv.DictReader(source)
        required = {"trajectory", "position", "mask", "rollout", "old"}
        if not required.issubset(reader.fieldnames or []):
            raise ValueError("需要列 trajectory,position,mask,rollout,old")
        for row in reader:
            name = (row["trajectory"] or "").strip()
            try:
                pos = int(row["position"])
                if not name or pos < 0 or (name, pos) in seen or row["mask"] not in ("0", "1"):
                    raise ValueError("轨迹名缺失、位置无效或重复、掩码非 0/1")
                seen.add((name, pos))
                entries = groups[name]
                if row["mask"] == "0":
                    continue  # 先排除工具和填充，避免 0 乘负无穷得到 NaN
                rollout, old = float(row["rollout"]), float(row["old"])
                if not all(math.isfinite(x) and x <= 0 for x in (rollout, old)):
                    raise ValueError("有效位置需要有限且非正的自然对数概率")
                entries.append((pos, old - rollout))
            except (TypeError, ValueError) as exc:
                raise ValueError(f"CSV 第 {reader.line_num} 行有误，{exc}") from exc
    if not groups:
        raise ValueError("没有轨迹")
    return groups


def ratio_text(log_weight):
    # 仅保护显示，保留未裁剪的 log_weight 供判断。这里不写回任何训练权重。
    return f"{math.exp(log_weight):.6g}" if abs(log_weight) <= 700 else "see_logW"


def analyze(groups):
    print("trajectory  n  p99_abs  max_abs@pos  outside  logW  W")
    for name, pairs in groups.items():
        if not pairs:
            print(name, "EMPTY (无有效词元)")
            continue
        absolute = sorted(abs(delta) for _, delta in pairs)
        n = len(pairs)
        p99 = absolute[math.ceil(0.99 * n) - 1]
        peak = max(pairs, key=lambda pair: abs(pair[1]))[0]
        outside = sum(not math.log(0.8) <= d <= math.log(1.2) for _, d in pairs)
        total = math.fsum(d for _, d in pairs)
        print(f"{name}  {n}  {p99:.4f}  {absolute[-1]:.4f}@{peak}  "
              f"{outside}  {total:+.4f}  {ratio_text(total)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", help="UTF-8 CSV，列为 trajectory,position,mask,rollout,old")
    parser.add_argument("--length", type=int, default=1000, help="合成序列长度，默认 1000")
    args = parser.parse_args()
    if args.csv:
        try:
            analyze(read_csv(args.csv))
        except (ValueError, OSError, csv.Error, OverflowError) as exc:
            parser.error(str(exc))
        return
    if not 1 <= args.length <= 100000:
        parser.error("长度范围为 1 至 100000")
    n = args.length
    demo_objectives()
    analyze({
        "same_sign": [(i, 0.01) for i in range(n)],
        "alternate": [(i, 0.01 if i % 2 == 0 else -0.01) for i in range(n)],
        "one_spike": [(i, 2.0 if i == n // 2 else 0.0) for i in range(n)],
    })


if __name__ == "__main__":
    main()
