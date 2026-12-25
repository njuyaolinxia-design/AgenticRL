"""问道 AI Infra | 从第六关的覆盖率，到重试后还能相信的判卷表。

在文件所在目录运行 python3 receipts.py 。仅使用标准库。
想自己改代码，可把 summarize 替换成自己的实现，再运行 python3 receipts.py --check。
"""
import argparse

# 同一道题，同一个模型和测试版本。每份只应有一个确定的最终分数。
# None 表示暂时拿不到判定。超时后可以晚到一条有效回执。
EXPECTED = ("A", "B", "C", "D")
BASE = [("A", 1), ("B", 0), ("C", None), ("D", None)]
CASES = [
    ("四份都回信", BASE),
    ("A 的回信又送了一次", BASE + [("A", 1)]),
    ("D 没有回信", BASE[:-1]),
    ("多了一条 A，少了一条 D", BASE[:-1] + [("A", 1)]),
    ("C 后来判定为 0", BASE + [("C", 0)]),
    ("A 先报 1 又报 0", BASE + [("A", 0)]),
    ("混入别组的 E", BASE + [("E", 1)]),
]


def old_count(rows):
    # 故意保留的反例。按回执行数计分母，同一卷多回一条就会改变结果。
    scores = {key: score for key, score in rows if score is not None}
    return len(scores) / len(rows) if rows else None


def summarize(expected, rows):
    """按应交名单核对。冲突记为待核验，外来编号单列，两种情况都阻止整组放行。"""
    wanted = set(expected)
    if len(wanted) != len(expected) or not wanted:
        raise ValueError("应交名单要非空，且每个编号只能出现一次")
    votes = {key: set() for key in expected}
    received, foreign = set(), set()
    for key, score in rows:
        if key not in wanted:
            foreign.add(key)
            continue
        received.add(key)
        if score is None:
            continue
        if score not in (0, 1):
            raise ValueError("本练习只允许 0 分、1 分和待判")
        votes[key].add(score)
    scored = {key: next(iter(v)) for key, v in votes.items() if len(v) == 1}
    conflict = {key for key, v in votes.items() if len(v) > 1}
    missing = wanted - received
    pending = received - set(scored) - conflict
    return {
        "已判": scored,
        "没回信": sorted(missing),
        "已回但待判": sorted(pending),
        "分数冲突": sorted(conflict),
        "外来编号": sorted(foreign),
        "覆盖率": len(scored) / len(wanted),
        "可整组放行": len(scored) == len(wanted) and not foreign,
    }


def check():
    for (name, rows), fraction in zip(CASES, [.5, .5, .5, .5, .75, .25, .5], strict=True):
        got = summarize(EXPECTED, rows)
        assert got["覆盖率"] == fraction, name
        assert got == summarize(EXPECTED, rows[::-1]), name
        assert got == summarize(EXPECTED, rows + rows), name
        assert not got["可整组放行"], name
        assert got["已判"]["B"] == 0, name
    assert summarize(EXPECTED, [])["没回信"] == list(EXPECTED)
    assert summarize(EXPECTED, CASES[3][1])["没回信"] == ["D"]
    assert summarize(EXPECTED, CASES[3][1])["已回但待判"] == ["C"]
    assert summarize(EXPECTED, CASES[5][1])["分数冲突"] == ["A"]
    assert summarize(EXPECTED, CASES[6][1])["外来编号"] == ["E"]
    complete = BASE + [("C", 1), ("D", 0)]
    assert summarize(EXPECTED, complete)["可整组放行"]
    assert not summarize(EXPECTED, complete + [("E", 1)])["可整组放行"]
    print("通过 7 组样例、乱序与整批重送对照，以及空批、完整批和外来回执的检查。")


def show(name, rows):
    result = summarize(EXPECTED, rows)
    naive = old_count(rows)
    print(name, "  按回执行数", "无回执" if naive is None else f"{naive:.1%}",
          "  按应交名单 %.1f%%" % (result["覆盖率"]*100))
    print("  ", {k: v for k, v in result.items() if k != "覆盖率" and (v or k == "可整组放行")})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="只使用模拟数据的判卷练习。需 Python 3.10 及以上。")
    parser.add_argument("--check", action="store_true", help="运行回归测试")
    parser.add_argument("--show", action="store_true", help="直接看所有对照")
    args = parser.parse_args()
    if args.check:
        if not __debug__:
            parser.error("请去掉 Python 优化选项，让 assert 检查生效")
        check()
    elif args.show:
        for title, data in CASES:
            show(title, data)
    else:
        print("应交 A、B、C、D 各一份。1 是通过，0 是失败，? 表示系统超时或报错。")
        print("名单外的回执单独查，不能计入本组。")
        print("同号、同分是重送。分数矛盾，先把这一份隔离。")
        print("请先猜已判定的比例。可以只按回车看核对结果。")
        for title, data in CASES:
            print()
            print(title, "  ".join(k + ("?" if s is None else str(s)) for k,s in data))
            try:
                value = input("你算的覆盖率（%） ").strip().rstrip("%％")
            except EOFError:
                break
            if value:
                try:
                    match = abs(float(value)-summarize(EXPECTED,data)["覆盖率"]*100) < 0.01
                    print("算对了。" if match else "请再对一遍已判定的编号。")
                except ValueError:
                    print("先看计算结果。")
            show(title,data)
        print("最后想一想，两种算法给出相同百分比，能证明收到的编号齐全吗？")
