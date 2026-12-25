"""问道 AI Infra · 归档塔训练恢复。教学模拟，Python 3.10+ 标准库，无需 GPU。

python3 recovery_mission.py
python3 recovery_mission.py --step 10 --first 57
python3 recovery_mission.py --step 10 --first 41
python3 recovery_mission.py --check

只在内存里核对存档和包编号，不读写实际模型。
"""

import argparse
from typing import NamedTuple


SHARDS = 1024


class Ticket(NamedTuple):
    size: int     # 每步用几包
    done: int     # 中断前算完了几步
    fetched: int  # 数据程序提前读到第几包
    saves: list   # 每项依次为步数、通过检查的文件数、是否已提交


CASES = [
    Ticket(4, 13, 56, [(8, 1024, True), (10, 1024, True),
                       (11, 1023, True), (12, 1024, False)]),
    Ticket(3, 20, 66, [(14, 1024, True), (16, 1024, True),
                       (18, 1024, False), (20, 1020, False)]),
    Ticket(5, 12, 65, [(8, 1024, True), (10, 1024, True), (12, 1024, True)]),
    Ticket(2, 31, 68, [(30, 1023, True), (27, 1024, True), (24, 1024, True)]),
    Ticket(8, 15, 128, [(9, 1024, True), (11, 1024, False), (13, 1021, True)]),
    Ticket(4, 18, 80, [(14, 1024, True), (12, 1024, True),
                       (16, 1024, True), (18, 1023, False)]),
    Ticket(6, 11, 78, [(10, 1024, False), (8, 1024, True), (6, 1024, True)]),
    Ticket(5, 24, 130, [(18, 1024, True), (20, 1023, True),
                        (22, 1024, True), (24, 1024, False)]),
    Ticket(3, 16, 54, [(10, 1024, True), (14, 1024, True),
                       (12, 1024, True), (16, 1023, True)]),
]


def my_plan(ticket):
    """动手改这里。返回 (恢复步数, 首包编号, 重算包数)，没有可靠存档则返回 None。"""
    # 旧方案随手挑了清单最后一行，还跳过了所有提前读进来的数据。
    # 先找符合要求的最大步数，再用 ticket.size 和 ticket.done 计算。
    step = ticket.saves[-1][0]
    return step, ticket.fetched + 1, 0


def reference(ticket):
    """按步数从大到小核对，取第一个可用的存档。"""
    for step, valid, committed in sorted(ticket.saves, reverse=True):
        if committed and valid == SHARDS:
            saved = step * ticket.size
            return step, saved + 1, ticket.done * ticket.size - saved
    return None


def simulate(ticket, step, first):
    """模拟恢复后的包序列。None 表示不能加载该存档。"""
    if not any(s == step and count == SHARDS and committed
               for s, count, committed in ticket.saves):
        return None
    if type(first) is not int or not 1 <= first <= ticket.fetched + 1:
        raise ValueError(f"首包编号应在 1 到 {ticket.fetched + 1} 之间")
    packs = []
    for i in range(1, ticket.fetched + 1):
        if i <= step * ticket.size:
            packs.append("已存" if i < first else "重复")
        elif i < first:
            packs.append("漏掉")
        else:
            packs.append("重算" if i <= ticket.done * ticket.size else "首次算")
    return packs


def grade():
    tests = CASES + [
        Ticket(2, 4, 10, [(4, 1023, True), (2, 1024, False)]),
        Ticket(4, 6, 24, [(6, 1024, True), (2, 1024, True)]),
    ]
    failed = 0
    for i, ticket in enumerate(tests):
        candidate = my_plan(ticket)
        expected = reference(ticket)
        if candidate == expected and (candidate is None or
                                       all(type(n) is int for n in candidate)):
            print(f"工单 {i} 通过")
        else:
            failed += 1
            print(f"工单 {i} 待修复。你的结果 {candidate}，预期 {expected}")
    print(f"已通过 {len(tests)-failed} / {len(tests)} 组。")
    return int(bool(failed))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--case", type=int, choices=range(len(CASES)), default=0)
    parser.add_argument("--step", type=int, help="选用第几步的存档，默认挑步数最大的")
    parser.add_argument("--first", type=int, help="首包编号，默认跳过全部预读数据")
    parser.add_argument("--check", action="store_true", help="检查 my_plan 函数")
    args = parser.parse_args()
    if args.check:
        return grade()

    t = CASES[args.case]
    step = max(row[0] for row in t.saves) if args.step is None else args.step
    first = t.fetched + 1 if args.first is None else args.first
    print(f"每步 {t.size} 包，算完 {t.done} 步，提前读到第 {t.fetched} 包。")
    for s, valid, committed in t.saves:
        mark = "已提交" if committed else "未提交"
        print(f"第 {s} 步，文件完好 {valid}/{SHARDS}，{mark}")
    try:
        packs = simulate(t, step, first)
    except ValueError as err:
        parser.error(str(err))
    if packs is None:
        print(f"第 {step} 步无法恢复。先确认存档存在、文件齐全且已提交。")
        return 0
    print(f"恢复到第 {step} 步，从第 {first} 包继续。")
    for name in ("已存", "重复", "漏掉", "重算", "首次算"):
        ids = [i for i, state in enumerate(packs, start=1) if state == name]
        if ids:
            print(f"{name} {len(ids)} 包，编号 {ids[0]} 到 {ids[-1]}。")
    if "重复" in packs or "漏掉" in packs:
        print("请调整首包编号。")
    elif step != reference(t)[0]:
        print("输入顺序正确。选更晚的可靠存档可以少重算一些。")
    else:
        print(f"验收通过。没有遗漏或重复，重算 {packs.count('重算')} 包。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
