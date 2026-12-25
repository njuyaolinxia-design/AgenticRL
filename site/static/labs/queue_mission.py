"""问道 AI Infra · 百工坊训练队列。使用 Python 3.10+ 标准库，无需 GPU。

python3 queue_mission.py
python3 queue_mission.py --workers 2 --rate 10
python3 queue_mission.py --case 2 --workers 4 --rate 9
python3 queue_mission.py --check

前两行命令分别复现原方案和修复方案。最后一条命令验收你写的调度函数。
"""

import argparse
from typing import NamedTuple


class Ticket(NamedTuple):
    start: int    # 观察前已排队多少份
    seconds: int  # 观察多久
    ceiling: int  # 每秒最多能生成几份
    base: int     # 原有工位每秒合计最多训练几份
    extra: int    # 每租一个新工位，每秒增加多少处理能力
    floor: int    # 每秒至少要生成几份
    pause: int    # 开头多少秒只生成，不训练


LIMIT = 5
CASES = [
    Ticket(40, 10, 12, 8, 3, 9, 0),
    Ticket(15, 6, 10, 6, 3, 6, 1),
    Ticket(28, 8, 11, 7, 2, 8, 1),
    Ticket(24, 10, 13, 9, 3, 8, 1),
    Ticket(40, 10, 14, 10, 3, 11, 1),
    Ticket(32, 8, 12, 8, 3, 9, 1),
    Ticket(18, 6, 12, 8, 4, 9, 1),
    Ticket(24, 8, 13, 8, 3, 8, 1),
    Ticket(30, 10, 13, 7, 2, 8, 1),
]


def my_plan(ticket):
    """动手改这里。返回 (新增工位数, 每秒生成数)。无解时返回 None。"""
    # 旧方案忽略了积压。先从 0 到 LIMIT 尝试新增工位数。
    # 同一工位数下，从 ceiling 到 floor 尝试生成速度。
    # 调用 replay，检查最后一行的 waiting 是否为零。
    return 0, ticket.ceiling


class Row(NamedTuple):
    second: int
    generated: int
    trained: int
    waiting: int


def replay(ticket, workers, rate):
    """每秒先生成，再训练。没有抛弃或重复使用任何已生成的答案。"""
    if type(workers) is not int or not 0 <= workers <= LIMIT:
        raise ValueError("新增工位数应为 0 到 5 的整数")
    if type(rate) is not int or not 0 <= rate <= ticket.ceiling:
        raise ValueError(f"生成速度应为 0 到 {ticket.ceiling} 的整数")
    capacity = ticket.base + workers * ticket.extra
    waiting = ticket.start
    rows = []
    for second in range(1, ticket.seconds + 1):
        waiting += rate
        trained = 0 if second <= ticket.pause else min(waiting, capacity)
        waiting -= trained
        rows.append(Row(second, rate, trained, waiting))
    return rows


def reference(ticket):
    """独立验算。这里停机只发生在开头，生成速度固定，恢复后能力恒定。"""
    active = ticket.seconds - ticket.pause
    for workers in range(LIMIT + 1):
        budget = active * (ticket.base + workers * ticket.extra)
        rate = min(ticket.ceiling, (budget - ticket.start) // ticket.seconds)
        if rate >= ticket.floor:
            return workers, rate
    return None


def grade():
    """检查网页上的 9 组数据，加上刚好满载和无解两种边界。"""
    tests = CASES + [Ticket(0, 5, 8, 8, 2, 1, 0), Ticket(100, 2, 8, 8, 2, 1, 1)]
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
    parser.add_argument("--workers", type=int, default=0, help="新增工位数")
    parser.add_argument("--rate", type=int, help="每秒生成份数，默认用原速度")
    parser.add_argument("--check", action="store_true", help="检查 my_plan 函数")
    args = parser.parse_args()
    if args.check:
        return grade()

    ticket = CASES[args.case]
    rate = ticket.ceiling if args.rate is None else args.rate
    try:
        rows = replay(ticket, args.workers, rate)
    except ValueError as err:
        parser.error(str(err))
    print(f"原有 {ticket.start} 份，开头停训 {ticket.pause} 秒。")
    print("秒数  新生成  实际训练  仍等候")
    for row in rows:
        print(f"{row.second:4} {row.generated:6} {row.trained:8} {row.waiting:7}")
    used = sum(row.trained for row in rows)
    print(f"已训练 {used} 份，仍等候 {rows[-1].waiting} 份。")
    if rate < ticket.floor:
        print(f"生成太少，每秒至少需要 {ticket.floor} 份。")
    elif rows[-1].waiting:
        print("积压没有清完。请提高处理能力或适当降低生成速度。")
    elif (args.workers, rate) != reference(ticket):
        print("队列已清空，试试少租工位，或在相同工位下提高生成速度。")
    else:
        print("验收通过。按时清空，工位最省，且在此条件下生成最多。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
