"""两条解码通道，三个请求。只跟踪新增 KV 和页号，不执行模型。Python 3.10+。"""
import argparse
from collections import deque


def simulate(lengths, block, pages, continuous):
    """按 A、B、C 排队。每步先为所有活跃请求分配空间，步末才回收。"""
    limit = dict(zip("ABC", lengths))
    waiting = deque(limit)
    slots = [None, None]
    used = dict.fromkeys(limit, 0)
    table = {name: [] for name in limit}
    free = set(range(pages))
    step = 0
    label = "连续组批" if continuous else "固定组批"
    print(label)

    while waiting or any(slots):
        step += 1
        if continuous or not any(slots):
            for i, name in enumerate(slots):
                if name is None and waiting:
                    slots[i] = waiting.popleft()
        active = [name for name in slots if name is not None]

        # 空页必须在这一步开始时就够用，不能预支步末归还的页。
        need = [name for name in active if used[name] % block == 0]
        if len(need) > len(free):
            required = pages - len(free) + len(need)
            print(f"第 {step} 步需 {required} 页，只有 {pages} 页，停止模拟")
            return
        for name in need:
            page = min(free)
            free.remove(page)
            table[name].append(page)
        for name in active:
            used[name] += 1

        # 独占页。每页要么空闲，要么只出现在一条请求的块表中。
        held = [page for name in active for page in table[name]]
        assert len(held) == len(set(held)) == pages - len(free)
        assert free.isdisjoint(held)
        waste = len(held) * block - sum(used[name] for name in active)
        state = [f"{n}{table[n]}" if n else "空" for n in slots]
        print(f"{step}  {state[0]} | {state[1]}  页内空位 {waste}")

        for i, name in enumerate(slots):
            if name is not None and used[name] == limit[name]:
                free.update(table[name])
                table[name].clear()
                slots[i] = None

    assert used == limit and len(free) == pages
    print(f"{label}完成 {sum(lengths)} 个词元，共 {step} 步")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lengths", nargs=3, type=int, default=[2, 6, 2],
                        metavar=("A", "B", "C"), help="三条请求的解码步数")
    parser.add_argument("--block", type=int, default=2, help="每页能放几个词元")
    parser.add_argument("--pages", type=int, default=3, help="物理页总数")
    args = parser.parse_args()
    if min(*args.lengths, args.block, args.pages) < 1:
        parser.error("解码步数、每页大小、页数都应为正整数")
    for continuous in (False, True):
        simulate(args.lengths, args.block, args.pages, continuous)


if __name__ == "__main__":
    main()
