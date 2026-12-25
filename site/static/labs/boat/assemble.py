"""独立组装。运行 python3 assemble.py。需要提示时，加 --hint 1、2 或 3。"""
import argparse
import json
from unittest.mock import patch

import boat


def one_step(step, weights, deliver):
    """只改这个函数。使用 boat.py 提供的零件，接好一批训练。

    输入 step 从 1 开始，weights 是更新前的两个偏好值，不能原地改写。
    必须调用一次 deliver(判分结果)，它返回 (收到的回执, 按编号存放的原件)。
    输出 (新偏好值, 核对过的 16 条回执)，按试航编号排序。
    同号冲突或缺少必要原件时，保留 ValueError，让本批停在更新之前。
    """
    # 在下方写自己的代码。先列出每一步要交给下一步的变量。
    raise NotImplementedError("先补齐 one_step。需要线索可运行 python3 assemble.py --hint 1")


HINTS = [
    "先拿旧参数选航向，判分后交给 deliver。用收到的回执和原件核账，核对成功才能更新。",
    "从 boat.sample 和 boat.judge 开始。第 k 批用 v(k−1)。规则选 boat.REFERENCE，每包 boat.BATCH 条。",
    "用 rows, archive = deliver(receipts) 拿回两份数据。boat.reconcile(rows, step, archive, boat.REFERENCE) "
    "返回两个值，只有第一个交给 boat.update(weights, batch, boat.REFERENCE)。最后返回两个值。",
]


def check():
    # 先得到不中断的干净参考答案，保留每批参数供逐步定位。
    reference = boat.initial()
    versions = [reference["weights"]]
    for step in range(1, boat.STEPS + 1):
        boat.train(reference, step, boat.REFERENCE, lambda *args, **kwargs: None)
        versions.append(reference["weights"])

    def try_step(step, weights, fault=""):
        expected = reference["accepted"][(step - 1) * boat.BATCH:step * boat.BATCH]
        sent = 0

        def deliver(receipts):
            nonlocal sent
            sent += 1
            if receipts != expected:
                raise SystemExit(f"第 {step} 批判分结果不匹配。核对采样版本、旧参数和奖励。")
            archive = {row["id"]: row.copy() for row in receipts}
            rows = [row.copy() for row in receipts]
            if step == 3:
                rows[1] = rows[0].copy()  # 同时制造重复与缺失
                old = boat.sample(3, 1, versions[1])
                rows[2] = boat.judge(old[2:3], boat.REFERENCE, 1)[0]
                if fault == "缺原件":
                    del archive["B03-02"]
                if fault == "冲突":
                    rows[1]["reward"] *= -1
            return rows[::-1], archive  # 乱序到达

        result = one_step(step, weights, deliver)
        if sent != 1:
            raise SystemExit(f"第 {step} 批调用了 {sent} 次 deliver，应该恰好一次。")
        if not isinstance(result, tuple) or len(result) != 2:
            raise SystemExit("请返回两个值，依次为新偏好值和核对过的回执列表。")
        new_weights, batch = result
        if batch != expected:
            raise SystemExit(f"第 {step} 批回执不符。要核账、去重、补回正确版本，按编号返回。")
        if weights != versions[step - 1] or new_weights != versions[step]:
            raise SystemExit(f"第 {step} 批参数不符。保留输入参数，核对后只更新一次。")
        return new_weights, batch

    state = boat.initial()
    for step in range(1, boat.STEPS + 1):
        new_weights, batch = try_step(step, state["weights"])
        state.update(version=step, weights=new_weights)
        state["accepted"].extend(batch)
        if step == boat.SAVE_AT:
            # 在内存中写出再读回，丢掉原对象，下一批从存档版本继续。
            state = json.loads(json.dumps(state))
            print("已读回 v4，保留 64 条。继续第 5 批。")
    if state != reference:
        raise SystemExit("续训与连续基线不一致。检查每批编号和两个偏好值。")

    for fault in ("缺原件", "冲突"):
        weights = versions[2].copy()
        with patch.object(boat, "update", wraps=boat.update) as update:
            try:
                try_step(3, weights, fault)
            except ValueError:
                if update.called or weights != versions[2]:
                    raise SystemExit(f"{fault}时已经动过模型，请先核账再更新。")
                print(f"{fault}时已停止更新。")
            else:
                raise SystemExit(f"{fault}时必须抛出 ValueError。请让核账错误传给调用者。")
    print("独立组装通过 · v8 · 128 条 · 断点续训一致")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--hint", type=int, choices=[1, 2, 3], help="按需查看提示")
    args = parser.parse_args()
    if args.hint:
        print(HINTS[args.hint - 1])
    else:
        try:
            check()
        except (NotImplementedError, TypeError, NameError, AttributeError, KeyError, ValueError) as exc:
            raise SystemExit(f"检查 one_step 的输入和返回值。{exc}") from exc
