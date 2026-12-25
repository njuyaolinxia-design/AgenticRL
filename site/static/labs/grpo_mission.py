"""问道 AI Infra · 明镜湖。用 Python 3.10+ 标准库训练一个只会答 7 或 9 的模型。

python3 grpo_mission.py
python3 grpo_mission.py --rule reverse --rounds 3 --steps 1
python3 grpo_mission.py --ticket 1
python3 grpo_mission.py --check
python3 grpo_mission.py --mine

每轮答四次，每次只选一个数字。每组按总体标准差缩放，同分时优势为零。
这里省略了参考模型的 KL 惩罚。概率按固定种子抽样，便于和网页逐轮对照。
"""

import argparse
from math import exp, isclose, isfinite
from statistics import mean, pstdev


# 先改下面两个函数，保存后加 --check 验收。用 --mine 观察自己的更新结果。
def my_advantages(scores):
    """返回四份答卷的优势。起始代码只减了均分，试着再除以总体标准差。"""
    # mean(scores) 求平均，pstdev(scores) 求总体标准差。同分时别除以零。
    avg = mean(scores)
    return [s - avg for s in scores]


def my_term(ratio, advantage):
    """返回一份答卷对训练目标的贡献。起始代码没考虑裁剪。"""
    # 先把概率比限制到 0.8 至 1.2。分别乘以优势后，取两个结果中较小的值。
    return ratio * advantage


# 每张工单独立计算。三个字段依次为四个分数、第一份回答的旧概率和当前概率（百分数）。
CASES = [
    ([2, 0, 2, 0], 50, 70),
    ([0, 2, 2, 0], 50, 30),
    ([4, 0, 0, 4], 40, 32),
    ([1, 3, 3, 1], 40, 60),
    ([5, 1, 5, 1], 50, 55),
    ([2, 6, 2, 6], 50, 45),
    ([6, 2, 2, 6], 40, 20),
    ([1, 5, 1, 5], 40, 48),
]


def advantages(scores):
    """按组比较。每份答案偏离均分多少个标准差？"""
    center = mean(scores)
    scale = pstdev(scores)
    if scale == 0:
        return [0.0] * len(scores)
    return [(score - center) / scale for score in scores]


def term(ratio, advantage):
    """原始项和裁剪项相比较。负优势下，乘法会改变大小关系。"""
    limited = min(max(ratio, 0.8), 1.2)
    return min(ratio * advantage, limited * advantage)


def evaluate(scores, old_pct, now_pct):
    """只核算第一份回答，不用四份的均值代替这一份的目标贡献。"""
    first = advantages(scores)[0]
    ratio = now_pct / old_pct
    return mean(scores), first, ratio, term(ratio, first)


def slope(ratio, advantage, mine):
    """概率比增加一点，目标贡献怎样变？两端点处约定用区间内的斜率。"""
    if mine:
        # 从你写的函数取相邻两点，算出斜率。步子朝同一段内走，避开拐点。
        delta = 0.00001 if 0.8 <= ratio <= 1 or ratio > 1.2 else -0.00001
        return (my_term(ratio + delta, advantage) - my_term(ratio, advantage)) / delta
    # 默认演示用精确斜率。朝有利方向走得过远时，这一项就不再推动更新。
    if (advantage > 0 and ratio > 1.2) or (advantage < 0 and ratio < 0.8):
        return 0.0
    return advantage


def train(rounds=6, steps=3, rule="honest", mine=False):
    """每轮重新采样。组内反复更新时，旧概率、答案和优势保持不变。"""
    if rule not in ("honest", "reverse", "flat"):
        raise ValueError("打分规则无效")
    if not 1 <= rounds <= 20 or not 1 <= steps <= 5:
        raise ValueError("轮数应为 1 至 20，每组更新 1 至 5 步")
    z = 0.0  # 唯一可调的参数。增大它会让模型更常选 7。
    state = 1
    history = []
    for _ in range(rounds):
        old = 1 / (1 + exp(-z))
        answers = []
        for _ in range(4):
            state = (1664525 * state + 1013904223) % (2 ** 32)
            answers.append(7 if state / (2 ** 32) < old else 9)

        if rule == "flat":
            scores = [1] * 4
        else:
            preferred = 7 if rule == "honest" else 9
            scores = [int(a == preferred) for a in answers]
        adv = my_advantages(scores) if mine else advantages(scores)

        gradients = []
        for _ in range(steps):
            p = 1 / (1 + exp(-z))
            pushes = []
            for answer, a in zip(answers, adv, strict=True):
                # 选 9 的概率是 1 - p。分子和分母都必须对应当时选的数字。
                ratio = p / old if answer == 7 else (1 - p) / (1 - old)
                # 对 z 求导时，概率比的导数是 ratio × (选了 7 的指示值 - p)。
                pushes.append(slope(ratio, a, mine) * ratio * (int(answer == 7) - p))
            gradient = mean(pushes)
            gradients.append(gradient)
            z += 0.8 * gradient  # 朝组平均目标增大的方向走一步
        history.append(dict(answers=answers, scores=scores, advantages=adv, before=old,
                            after=1 / (1 + exp(-z)), gradients=gradients))
    return history


def grade():
    """分别核对两个函数，以免第一处出错遮住第二处的原因。"""
    tests = CASES + [
        ([1, 1, 1, 1], 50, 70),  # 同分
        ([1, 0, 0, 0], 50, 75),  # 正优势，超过上界
        ([0, 1, 1, 1], 50, 25),  # 负优势，低于下界
        ([1, 2, 3, 4], 50, 70),  # 负优势，超过上界
    ]

    def matches(value, target):
        return (type(value) in (int, float) and isfinite(value)
                and isclose(value, target, abs_tol=1e-9))

    passed = 0
    for i, (scores, old, now) in enumerate(tests, 1):
        expected = advantages(scores)
        ratio = now / old
        goal = term(ratio, expected[0])
        try:
            result = my_advantages(scores.copy())
            value = my_term(ratio, expected[0])
        except (ArithmeticError, TypeError, ValueError) as error:
            print(f"第 {i} 组 {scores}，请检查两个函数。{error}")
            continue
        ok = (isinstance(result, list) and len(result) == len(expected)
              and all(matches(x, y) for x, y in zip(result, expected)))
        if not ok:
            print(f"第 {i} 组 {scores}，你的优势 {result}，预期 {expected}。")
        if not matches(value, goal):
            print(f"第 {i} 组，概率比 {ratio:g}，优势 {expected[0]:g}。你的贡献 {value}，预期 {goal:g}。")
        elif ok:
            passed += 1
    print(f"已通过 {passed} / {len(tests)} 组。")
    return int(passed != len(tests))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--rounds", type=int, choices=range(1, 21), default=6, help="重新答题几轮")
    parser.add_argument("--steps", type=int, choices=range(1, 6), default=3, help="同组更新几步")
    parser.add_argument("--rule", choices=("honest", "reverse", "flat"), default="honest",
                        help="按对错打分、对错颠倒、全给满分")
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--ticket", type=int, choices=range(1, len(CASES) + 1), help="复算网页工单")
    modes.add_argument("--check", action="store_true", help="验收你写的两个函数")
    modes.add_argument("--mine", action="store_true", help="用你写的两个函数训练")
    args = parser.parse_args()
    if args.check:
        return grade()
    if args.ticket is not None:
        scores, old, now = CASES[args.ticket - 1]
        avg, adv, ratio, contribution = evaluate(scores, old, now)
        print(f"工单 {args.ticket}，分数 {scores}，第一份回答的概率从 {old}% 变成 {now}%。")
        print(f"均分 {avg:g}，第一份优势 {adv:g}，概率比 {ratio:g}，目标贡献 {contribution:g}。")
        return 0

    rule = {"honest": "按对错打分", "reverse": "对错颠倒", "flat": "全给满分"}[args.rule]
    method = "自己的函数，斜率用相邻两点估算" if args.mine else "参考实现"
    print(f"6 + 1 等于几？{rule}，每组更新 {args.steps} 步。使用{method}。")
    for i, row in enumerate(train(args.rounds, args.steps, args.rule, args.mine), 1):
        print(f"第 {i} 轮，回答 {row['answers']}，得分 {row['scores']}。")
        print(f"选 7 的概率从 {row['before']:.1%} 变为 {row['after']:.1%}。")
        print("每步的平均梯度", [round(g, 6) for g in row["gradients"]])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
