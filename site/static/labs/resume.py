"""用一个临时目录演示断点提交、回退和复算。Python 3.9+，只依赖标准库。"""
import json
from pathlib import Path
import random
from tempfile import TemporaryDirectory

TASKS = "ABCDEF"
SEED = 17


def advance(cursor, total, rng, stop):
    """每次尝试消耗一个任务和一个随机数。total 代替需恢复的模型状态。"""
    rows = []
    for task in TASKS[cursor:stop]:
        draw = rng.randrange(1000)
        total += draw
        rows.append((task, draw))
    return rows, total


def save(root, cursor, total, rng, fail=False):
    # 在新目录写入，旧的完成记录一直保留。
    folder = root / str(cursor)
    folder.mkdir()
    (folder / "total").write_text(str(total), encoding="utf-8")
    if fail:
        raise InterruptedError("写完累计值，尚未保存数据位置和随机状态")
    payload = json.dumps([cursor, rng.getstate()])
    (folder / "state.json").write_text(payload, encoding="utf-8")
    # 同一文件系统内替换指针。示例只模拟进程中断，不保证断电后的持久性。
    pending = root / "next"
    pending.write_text(folder.name, encoding="utf-8")
    pending.replace(root / "latest")


def restore(root, reset_rng=False, skip=0):
    folder = root / (root / "latest").read_text(encoding="utf-8")
    total = int((folder / "total").read_text(encoding="utf-8"))
    cursor, state = json.loads((folder / "state.json").read_text(encoding="utf-8"))
    rng = random.Random(SEED)
    if not reset_rng:
        version, values, gauss = state
        rng.setstate((version, tuple(values), gauss))
    return advance(cursor + skip, total, rng, len(TASKS))


def main():
    reference, expected = advance(0, 0, random.Random(SEED), len(TASKS))
    with TemporaryDirectory() as temp:
        root = Path(temp)
        rng = random.Random(SEED)
        first, value = advance(0, 0, rng, 3)
        save(root, 3, value, rng)
        lost, value = advance(3, value, rng, 5)
        try:
            save(root, 5, value, rng, fail=True)
        except InterruptedError as error:
            print("第 5 步中断", error)
        print("最近提交", (root / "latest").read_text(encoding="utf-8"))
        print("连续运行，累计", expected)
        print("  提交前", reference[:3])
        print("  提交后", reference[3:])
        for label, options in [
            ("完整恢复", {}),
            ("只重设种子", {"reset_rng": True}),
            ("多跳一条", {"skip": 1}),
        ]:
            tail, total = restore(root, **options)
            combined = first + tail
            ids_ok = [k for k, _ in combined] == list(TASKS)
            same = combined == reference and total == expected
            print(label, "续跑", tail)
            print("  任务顺序", ids_ok, "完全一致", same)
            if same != (label == "完整恢复"):
                raise AssertionError("对照结果与预期不符")
        print("回退后需重算", [key for key, _ in lost])


if __name__ == "__main__":
    main()
