"""用 Python 3 运行。只依赖标准库，数字与问道 AI Infra 选路实验相同。"""
import argparse


def train(trials=6, gamma=0.9, alpha=0.5, explore=True):
    # 起点两个选择。近岸一步到，远岸需要先上桥，桥上只能向前。
    q = {"近岸": 0.0, "上桥": 0.0, "过桥": 0.0}
    for n in range(1, trials + 1):
        # 固定在偶数趟试远路。其余按估值选择，平手时走近路。
        via_bridge = (explore and n % 2 == 0) or q["上桥"] > q["近岸"]
        if via_bridge:
            # 第一步得 0 分，下一位置只有一个动作。
            target = 0 + gamma * q["过桥"]
            q["上桥"] += alpha * (target - q["上桥"])
            # 第二步是终点，目标只剩最后得到的 1 分。
            q["过桥"] += alpha * (1 - q["过桥"])
        else:
            q["近岸"] += alpha * (0.4 - q["近岸"])
        # 临时关掉探索来评估。评估本身不修改估值。
        choice = "远岸" if q["上桥"] > q["近岸"] else "近岸"
        print(n, "远路" if via_bridge else "近路",
              *(round(x, 4) for x in q.values()), choice)
    return q


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="比较练习的走法与评估时的选择")
    parser.add_argument("--trials", type=int, default=6)
    parser.add_argument("--gamma", type=float, default=0.9)
    parser.add_argument("--alpha", type=float, default=0.5)
    parser.add_argument("--greedy", action="store_true", help="全程只走当前估值最高的路")
    args = parser.parse_args()
    if not (1 <= args.trials <= 1000 and 0 <= args.gamma <= 1 and 0 <= args.alpha <= 1):
        parser.error("趟数取 1 到 1000，折扣和学习率都取 0 到 1")
    print("趟数 练习路线 近岸估值 上桥估值 过桥估值 评估选择")
    train(args.trials, args.gamma, args.alpha, not args.greedy)
