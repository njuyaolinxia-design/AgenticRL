"""独立搭建练习。只改下面三处 return，保存后反复运行 python3 practice.py。"""
import argparse
from pathlib import Path

import boat


def my_reward(scene, action):
    """第 1 题。礁石要绕行，开阔要直行。做对给 1 分，做错给 -1 分。"""
    # 可以写 if ...: return 1，再让其他情况返回 -1。
    return None


def my_fresh(version, expected):
    """第 2 题。version 是作答版本，expected 是本批要求的版本。"""
    # 相同才返回 True，旧版和未来版本都要拦住。比较相等用两个等号。
    return None


def my_gradient(action, p, score):
    """第 3 题。用奖励乘以「动作编号减去绕行概率」得到本条贡献。"""
    # 动作编号是 1（绕行）或 0（直行）。批内平均由训练器负责。
    return None


def check():
    tests = [
        (my_reward, ("礁石", "绕行"), 1),
        (my_reward, ("礁石", "直行"), -1),
        (my_reward, ("开阔", "绕行"), -1),
        (my_reward, ("开阔", "直行"), 1),
        (my_fresh, (2, 2), True),
        (my_fresh, (1, 2), False),
        (my_fresh, (3, 2), False),
        (my_gradient, ("绕行", 0.25, 1), 0.75),
        (my_gradient, ("直行", 0.25, 1), -0.25),
        (my_gradient, ("绕行", 0.75, -1), -0.25),
        (my_gradient, ("直行", 0.75, -1), 0.75),
    ]
    for fn, args, expected in tests:
        value = fn(*args)
        if value != expected or isinstance(value, bool) != isinstance(expected, bool):
            raise ValueError(f"先检查 {fn.__name__}{args}，应得到 {expected}，实际收到 {value}。")
    print("三个函数通过 11 个小测试。现在用你的代码接管整条训练流程。")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("practice-run"), help="新的输出目录")
    args = parser.parse_args()
    try:
        check()
        boat.run(args.out, rules=boat.Rules(my_reward, my_fresh, my_gradient))
    except (OSError, TypeError, ValueError) as exc:
        raise SystemExit(str(exc)) from exc
