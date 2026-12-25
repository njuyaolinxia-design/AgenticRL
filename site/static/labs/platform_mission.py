"""问道 AI Infra · 问道峰训练平台。教学模拟，Python 3.10+ 标准库，无需 GPU。

python3 platform_mission.py
python3 platform_mission.py --writers 3 --rate 11 --emergency 10
python3 platform_mission.py --check

每轮先生成、判分，再让训练端优先使用最早排队的整组答卷。
每组四份答案。所有容量都按组算，假设各卡独立、每轮速度固定。
"""

import argparse
from typing import NamedTuple


class Ticket(NamedTuple):
    cards: int     # 生成与训练可用的总卡数
    write: int     # 每张生成卡每轮能写的组数
    judge: int     # 判分服务每轮能判的总组数
    train: int     # 每张训练卡每轮能学的组数
    rounds: int    # 总轮数
    outage: int    # 从 1 开始编号，只有这一轮少一张训练卡
    limit: int     # 每轮结束时最多允许几组在排队


class Row(NamedTuple):
    sent: int      # 本轮发出的组数
    slots: int     # 最多能学几组
    trained: int   # 实际学完几组
    waiting: int   # 本轮结束还剩几组


CASES = [
    Ticket(7, 4, 11, 3, 4, 3, 2),
    Ticket(8, 4, 9, 3, 5, 3, 2),
    Ticket(6, 4, 10, 4, 4, 2, 1),
    Ticket(6, 5, 11, 3, 6, 4, 2),
    Ticket(8, 3, 16, 3, 4, 2, 2),
    Ticket(7, 2, 10, 5, 6, 5, 1),
    Ticket(5, 6, 10, 4, 5, 4, 3),
    Ticket(8, 4, 15, 4, 6, 3, 2),
    Ticket(7, 3, 15, 5, 5, 3, 1),
]


def my_plan(t):
    """动手改这里。返回 (生成卡数, 平时发题组数, 掉线那轮发题组数)。"""
    # 旧方案把约一半的卡给生成端，只看生成和判分能力，掉线时也不减速。
    # 先选平时能持续跑得最快的分法。同速时给生成端的卡越少越好。
    # 然后试着少发几组，直到没有超限且最终清空。尽量多发。
    writers = (t.cards + 1) // 2
    rate = min(writers * t.write, t.judge)
    return writers, rate, rate


def simulate(t, writers, rate, emergency):
    """积压全部保留到下一轮。返回逐轮记录，不会偷偷删除超限部分。"""
    if not all(type(n) is int for n in (writers, rate, emergency)):
        raise ValueError("请使用整数")
    if not 1 <= writers < t.cards:
        raise ValueError("生成和训练各至少需要一张卡")
    if not 1 <= rate <= min(writers * t.write, t.judge):
        raise ValueError("平时发题至少一组，不能超出生成或判分能力")
    if not 0 <= emergency <= rate:
        raise ValueError("掉线轮最多按平时发题量发，可以降到零")
    rows = []
    waiting = 0
    for number in range(1, t.rounds + 1):
        down = number == t.outage
        sent = emergency if down else rate
        active = t.cards - writers - (1 if down else 0)
        slots = active * t.train
        waiting += sent
        trained = min(waiting, slots)
        waiting -= trained
        rows.append(Row(sent, slots, trained, waiting))
    return rows


def reference(t):
    """独立核对所有分工和发题策略，按题目要求从可行方案里挑一个。"""
    options = []
    for w in range(1, t.cards):
        normal = min(w * t.write, t.judge, (t.cards - w) * t.train)
        for r in range(1, normal + 1):
            for e in range(r + 1):
                rows = simulate(t, w, r, e)
                if rows[-1].waiting == 0 and all(x.waiting <= t.limit for x in rows):
                    options.append((w, r, e))
    return min(options, key=lambda x: (-x[1], x[0], -x[2]))


def grade():
    tests = CASES + [
        Ticket(2, 4, 4, 3, 3, 3, 0),  # 唯一训练卡在最后一轮掉线
        Ticket(7, 5, 8, 2, 6, 1, 0),  # 不许积压
    ]
    passed = 0
    for index, t in enumerate(tests):
        answer = my_plan(t)
        expected = reference(t)
        if answer == expected and all(type(x) is int for x in answer):
            print(f"工单 {index} 通过")
            passed += 1
        else:
            print(f"工单 {index} 待修复。你的结果 {answer}，预期 {expected}")
    print(f"已通过 {passed} / {len(tests)} 组。")
    return int(passed != len(tests))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--case", type=int, choices=range(len(CASES)), default=0)
    parser.add_argument("--writers", type=int, help="生成卡数")
    parser.add_argument("--rate", type=int, help="平时每轮发几组")
    parser.add_argument("--emergency", type=int, help="一张训练卡掉线时发几组")
    parser.add_argument("--check", action="store_true", help="验收 my_plan 函数")
    args = parser.parse_args()
    if args.check:
        return grade()
    t = CASES[args.case]
    plan = args.writers, args.rate, args.emergency
    if all(x is None for x in plan):
        plan = my_plan(t)
    elif any(x is None for x in plan):
        parser.error("请一起给出 --writers、--rate 和 --emergency")
    try:
        rows = simulate(t, *plan)
    except ValueError as err:
        parser.error(str(err))
    w, r, e = plan
    print(f"生成 {w} 卡，训练 {t.cards - w} 卡。每轮发 {r} 组，第 {t.outage} 轮少一张训练卡，发 {e} 组。")
    for i, row in enumerate(rows, 1):
        print(f"第 {i} 轮，发 {row.sent} 组，能学 {row.slots} 组，学完 {row.trained} 组，剩余 {row.waiting} 组。")
    used = sum(x.trained for x in rows)
    peak = max(x.waiting for x in rows)
    print(f"已训练 {used} 组，最多排队 {peak} 组，上限 {t.limit} 组。")
    if r > (t.cards - w) * t.train:
        print("平时发得太多，训练端会持续积压。")
    elif peak > t.limit:
        print("排队超限。故障轮少发几组。")
    elif rows[-1].waiting:
        print("最后还有积压，给恢复后的训练留出更多余力。")
    elif plan != reference(t):
        print("没有积压。检查能否提升平时速度、减少生成卡或提高故障轮发题量。")
    else:
        print("验收通过。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
