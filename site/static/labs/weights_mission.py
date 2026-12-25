"""问道 AI Infra · 云枢关模型版本检查。Python 3.10+ 标准库，无需显卡。

python3 weights_mission.py
python3 weights_mission.py --machine 2 --keep 1 4
python3 weights_mission.py --check
"""

import argparse
from typing import NamedTuple


class Ticket(NamedTuple):
    target: int             # 训练端当前版本，也是新订单要求的版本
    limit: int              # 过去的独立答卷最多可落后几版
    probes: list[int]       # 各台机器刚刚试答时实际用的版本
    versions: list[int | None]  # 旧答卷各自的生成版本，None 表示缺记录


CASES = [
    Ticket(8, 1, [8, 7, 8], [7, 6, None, 8]),
    Ticket(12, 1, [11, 12, 12], [12, 10, 11, None, 9]),
    Ticket(9, 0, [9, 9, 7], [8, 9, None, 7, 9]),
    Ticket(20, 2, [20, 18, 20], [None, 17, 20, 18, 19]),
    Ticket(15, 1, [15, 15, 14], [14, None, 12, 15, 14]),
    Ticket(31, 2, [30, 31, 31], [29, 27, 28, None, 31]),
    Ticket(18, 0, [18, 16, 18], [None, 17, 18, 18, 16]),
    Ticket(11, 1, [11, 11, 9], [9, 11, 10, 9, None]),
    Ticket(24, 2, [24, 23, 24], [21, 22, None, 23, 24]),
]


def my_plan(ticket):
    """动手改这里。只有一台机器异常。返回 (机器编号, 可收答卷编号列表)。"""
    # 两种编号都从 1 开始。按原顺序保留符合条件的独立答卷。
    # 旧办法固定停 1 号机，收下所有答卷。试着用两次循环分别检查。
    return 1, list(range(1, len(ticket.versions) + 1))


def reference(ticket):
    """先按机器实测找异常，再按历史记录逐份验算。"""
    machine, = [i for i, v in enumerate(ticket.probes, 1) if v != ticket.target]
    earliest = ticket.target - ticket.limit
    keep = [i for i, v in enumerate(ticket.versions, 1)
            if v is not None and earliest <= v <= ticket.target]
    return machine, keep


def grade():
    tests = CASES + [
        Ticket(3, 0, [3, 3, 1], [None, None]),  # 缺记录
        Ticket(2, 2, [2, 1, 2], [0, 1, 2, 3]),  # 0 是版本号，3 比当前还新
    ]
    passed = 0
    for i, ticket in enumerate(tests):
        candidate = my_plan(ticket)
        expected = reference(ticket)
        if (candidate == expected and type(candidate[0]) is int
                and all(type(k) is int for k in candidate[1])):
            passed += 1
            print(f"工单 {i} 通过")
        else:
            print(f"工单 {i} 待修复。你的结果 {candidate}，预期 {expected}")
    print(f"已通过 {passed} / {len(tests)} 组。")
    return int(passed != len(tests))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--case", type=int, choices=range(len(CASES)), default=0)
    parser.add_argument("--machine", type=int, choices=(1, 2, 3), help="要暂停的机器编号")
    parser.add_argument("--keep", type=int, nargs="*", help="收下的答卷编号，用空格分隔")
    parser.add_argument("--check", action="store_true", help="验收 my_plan")
    args = parser.parse_args()
    if args.check:
        return grade()
    ticket = CASES[args.case]
    print(f"新订单要求 v{ticket.target}。")
    for i, version in enumerate(ticket.probes, 1):
        print(f"{i} 号机实际使用 v{version}")
    print(f"之前的答卷最多落后 {ticket.limit} 版。")
    for i, version in enumerate(ticket.versions, 1):
        record = "缺记录" if version is None else f"v{version}"
        print(f"第 {i} 份  {record}")
    if args.machine is None and args.keep is None:
        print("试着加上 --machine 和 --keep 指定要暂停的机器和能收的答卷。")
        return 0
    if args.machine is None or args.keep is None:
        parser.error("--machine 和 --keep 需要一起使用。")

    machine, keep = reference(ticket)
    if args.machine != machine:
        print("这台机器用的版本符合要求。请再检查另外两台。")
        return 1
    if sorted(args.keep) != keep:
        print("请再检查答卷。每份最多收一次，缺少记录的暂缓接收。")
        return 1
    print(f"验收通过。暂停 {machine} 号机，收下 {len(keep)} 份。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
