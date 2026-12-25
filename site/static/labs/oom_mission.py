"""问道 AI Infra · 拯救显存不足的训练任务。只需 Python 3.10+，无需显卡。

python3 oom_mission.py
python3 oom_mission.py --stage 3 --micro 2 --accumulation 2
python3 oom_mission.py --ticket 1 --stage 2 --micro 2 --accumulation 2
python3 oom_mission.py --check

前三条命令手动试配置。最后一条验收你写的 my_plan 函数。
本题按十进制 GB 估算，假设每份样本一样长，实际峰值还要上机测量。
"""

import argparse
from dataclasses import dataclass


@dataclass(frozen=True)
class Ticket:
    id: int          # 工单编号
    billions: int    # 模型的参数量，以十亿为单位
    cards: int       # 共同做训练的显卡数
    capacity: int    # 每张卡的容量，单位 GB
    reserve: int     # 每张卡留给临时开销的空间，单位 GB
    per_sample: int  # 每多同时处理一份样本，需多留多少 GB 中间结果
    target: int      # 每次更新模型，所有卡合起来要用几份样本


CASES = [
    Ticket(0, 7, 8, 24, 2, 3, 32),
    Ticket(1, 6, 8, 32, 2, 2, 32),
    Ticket(2, 4, 4, 32, 2, 3, 32),
    Ticket(3, 8, 8, 32, 4, 3, 64),
    Ticket(4, 3, 4, 32, 2, 2, 32),
    Ticket(5, 5, 8, 24, 2, 2, 32),
]


def my_plan(ticket):
    """动手改这里。返回 (分片等级, 每卡每轮份数, 累积轮数)，无解返回 None。"""
    # 先从 0 到 3 试分片等级。每级依次试每卡 8、4、2、1 份。
    # 目标份数必须是每轮总份数的整数倍，单卡合计不能超过容量。
    # 旧方案照搬固定配置。改好后用 --check 检查所有工单。
    return 0, 4, 1


def breakdown(ticket, stage, micro):
    """按每个参数 2 + 2 + 12 字节估算。十亿个字节刚好是 1 GB。"""
    if type(stage) is not int or stage not in range(4):
        raise ValueError("分片等级应为 0、1、2 或 3")
    if type(micro) is not int or micro not in (1, 2, 4, 8):
        raise ValueError("每卡每轮应处理 1、2、4 或 8 份")

    # 0 级每张卡各存一整份，1 级分摊优化器，2 级再分摊梯度，3 级再分摊权重。
    weights = 2 * ticket.billions / (ticket.cards if stage >= 3 else 1)
    gradients = 2 * ticket.billions / (ticket.cards if stage >= 2 else 1)
    optimizer = 12 * ticket.billions / (ticket.cards if stage >= 1 else 1)
    # micro 已经是每张卡的份数。每轮算完就能复用这部分空间。
    activations = ticket.per_sample * micro
    return {
        "权重": weights,
        "梯度": gradients,
        "优化器（含高精度权重副本）": optimizer,
        "本轮中间结果（激活值）": activations,
        "预留": ticket.reserve,
    }


def memory_gb(ticket, stage, micro) -> float:
    """每张卡需要的总空间，含预留。"""
    return sum(breakdown(ticket, stage, micro).values())


def reference(ticket):
    """独立验算。列出所有合格方案，先取等级最低的，同级取每轮份数最多的。"""
    plans = []
    for micro in (1, 2, 4, 8):
        rounds, extra = divmod(ticket.target, ticket.cards * micro)
        if extra or rounds < 1:
            continue
        for stage in range(4):
            if memory_gb(ticket, stage, micro) <= ticket.capacity:
                plans.append((stage, micro, rounds))
    return min(plans, key=lambda p: (p[0], -p[1]), default=None)


def grade():
    tests = CASES + [
        Ticket(6, 1, 4, 26, 2, 1, 32),  # 0 级刚好装满
        Ticket(7, 1, 4, 32, 2, 1, 12),  # 总份数限制了每卡每轮的份数
        Ticket(8, 8, 4, 24, 2, 1, 32),  # 分到 3 级仍装不下
        Ticket(9, 1, 4, 32, 2, 1, 10),  # 目标无法在各卡间平分
    ]
    passed = 0
    for ticket in tests:
        candidate = my_plan(ticket)
        expected = reference(ticket)
        if candidate == expected and (candidate is None or
                                      all(type(n) is int for n in candidate)):
            passed += 1
            print(f"工单 {ticket.id} 通过")
        else:
            print(f"工单 {ticket.id} 待修复。你的结果 {candidate}，预期 {expected}")
    print(f"已通过 {passed} / {len(tests)} 组。")
    return int(passed != len(tests))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--ticket", type=int, choices=range(len(CASES)), default=0, help="工单编号")
    parser.add_argument("--stage", type=int, choices=range(4), default=0, help="分片等级")
    parser.add_argument("--micro", type=int, choices=(1, 2, 4, 8), default=4, help="每卡每轮份数")
    parser.add_argument("--accumulation", type=int, default=1, help="累积多少轮再更新一次模型")
    parser.add_argument("--check", action="store_true", help="检查 my_plan 函数")
    args = parser.parse_args()
    if args.check:
        return grade()
    if args.accumulation < 1:
        parser.error("累积轮数至少为 1")

    ticket = CASES[args.ticket]
    total = memory_gb(ticket, args.stage, args.micro)
    batch = ticket.cards * args.micro * args.accumulation
    print(f"工单 {ticket.id}，{ticket.billions}B 模型，单卡容量 {ticket.capacity} GB。")
    print(f"分片等级 {args.stage}，每张卡的显存账单如下。")
    for label, size in breakdown(ticket, args.stage, args.micro).items():
        print(f"  {label} {size:g} GB")
    print(f"{ticket.cards} 张卡 × 每卡 {args.micro} 份 × 累积 {args.accumulation} 轮，目标 {ticket.target} 份。")
    if total > ticket.capacity:
        print(f"单卡超出 {total - ticket.capacity:g} GB。试试分摊更多数据或减小每轮份数。")
    if batch != ticket.target:
        print("更新一次模型用的份数不对。检查每轮份数和累积轮数。")
    if total <= ticket.capacity and batch == ticket.target:
        if (args.stage, args.micro, args.accumulation) == reference(ticket):
            print(f"验收通过。算上预留，单卡还剩 {ticket.capacity - total:g} GB。")
        else:
            print("装得下，份数也对。试试降低分片等级，或在同级增加每轮份数。")
    print(f"单卡合计 {total:g} GB")
    print(f"有效批量 {batch} 份")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
