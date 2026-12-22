"""估算 1 个数据并行组内的每卡显存和发送量。Python 3.10+，只用标准库。"""
import argparse
from math import isfinite


def resident(p, n, stage):
    """p 用十亿参数计，返回每卡 GB。stage=0 表示普通数据并行。"""
    weights = 2 * p / (n if stage >= 3 else 1)
    gradients = 2 * p / (n if stage >= 2 else 1)
    optimizer = 12 * p / (n if stage >= 1 else 1)
    return weights + gradients + optimizer


def sent_gb(p, n):
    """一次前向、一次反向，按环形通信算每卡发送的有效载荷。"""
    gather = 2 * p * (n - 1) / n   # 一遍 BF16 权重 AllGather
    scatter = 2 * p * (n - 1) / n  # 一遍 BF16 梯度 ReduceScatter
    return {
        "DP": 2 * scatter,         # 梯度 AllReduce
        "ZeRO-2": scatter + gather,
        "ZeRO-3": scatter + 2 * gather,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--params-b", type=float, default=7, help="十亿参数")
    parser.add_argument("--cards", type=int, default=8, help="数据并行组内卡数")
    parser.add_argument("--capacity", type=float, default=24, help="每卡容量 GB")
    parser.add_argument("--activation", type=float, default=6, help="每卡激活 GB")
    parser.add_argument("--workspace", type=float, default=5, help="每卡临时缓冲 GB")
    parser.add_argument("--bandwidth", type=float, default=100, help="每卡单向 GB/s")
    args = parser.parse_args()
    p, n = args.params_b, args.cards
    if n < 1 or any(not isfinite(x) or x <= 0 for x in (p, args.capacity, args.bandwidth)):
        parser.error("模型大小、卡数、容量和带宽都要是正数")
    if any(not isfinite(x) or x < 0 for x in (args.activation, args.workspace)):
        parser.error("激活和临时缓冲不得为负数或无穷大")

    print(f"{p:g}B，{n} 卡，每卡 {args.capacity:g} GB")
    for stage, label in enumerate(["DP", "ZeRO-1", "ZeRO-2", "ZeRO-3"]):
        base = resident(p, n, stage)
        peak = base + args.activation + args.workspace
        margin = args.capacity - peak
        print(f"{label} 常驻 {base:g} GB，峰值 {peak:g} GB，余量 {margin:g} GB")

    print("每卡每步发送量和带宽耗时估算")
    for label, sent in sent_gb(p, n).items():
        ms = 1000 * sent / args.bandwidth
        print(f"{label} 发送 {sent:g} GB，{ms:g} ms")


if __name__ == "__main__":
    main()
