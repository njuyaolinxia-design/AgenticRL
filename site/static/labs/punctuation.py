"""问道 AI Infra · 独立挑战第一案。Python 3.10+，只读已有训练日志。

python3 punctuation.py pairs-cpu/events.jsonl
python3 punctuation.py half/events.jsonl continued/events.jsonl
python3 punctuation.py pairs-cpu/events.jsonl --verl ../verl-pairs

请与 rescore.py 放在同一目录。只重放判分，不修改原文件，不更新模型。
"""
import argparse
from pathlib import Path
import re
import sys

sys.dont_write_bytecode = True
from rescore import marks, read_pairs, reference


# 最后一列是预期得分。第三行可以抓住“删掉所有点号”的错误修复。
GUARDS = (
    ("#### 68.", "68", 1),
    ("#### 6.8", "6.8", 1),
    ("#### 6.8", "68", 0),
    ("#### 69。我检查了 68 次。", "68", 0),
    ("#### 68..", "68", 0),
)


def repaired(text, target):
    """沿用严格取数，仅按本练习的规则处理完整数字后的单个句号。"""
    values = re.findall(r"#### (-?[0-9.,]+)", text[-300:])
    if not values:
        return 0
    value = values[-1].replace(",", "")
    if re.fullmatch(r"-?[0-9]+(?:\.[0-9]+)?\.", value):
        value = value[:-1]
    return int(value == target)


def replay(pairs, scorer=None):
    if len(pairs) != 96:
        raise ValueError("需要 48 组、96 份答卷")
    original, incident, fixed = [], [], []
    for i, (text, target) in enumerate(pairs):
        if i % 2 and pairs[i - 1][1] != target:
            raise ValueError(f"第 {i // 2 + 1} 组两份答卷的标准答案不同")
        # read_pairs 已按步号与请求号排好序，第二份是下标 1、3、5……
        modified = text + ("." if i % 2 else "")
        original.append(marks(text, target, scorer)[0])
        incident.append(marks(modified, target, scorer)[0])
        fixed.append(repaired(modified, target))
    return original, incident, fixed


def different(scores):
    """每题两份答案得分不同，算作一组。"""
    return sum(a != b for a, b in zip(scores[::2], scores[1::2]))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("logs", nargs="+", type=Path, help="六步训练生成的一个或多个 events.jsonl")
    parser.add_argument("--verl", type=Path, help="指定固定版源码目录，用原评分函数复核故障重放")
    args = parser.parse_args()
    try:
        scorer = reference(args.verl) if args.verl else None
        original, incident, fixed = replay(read_pairs(args.logs), scorer)
        print("只在副本里给每题的第二份答案加一个英文句号。")
        for name, scores in (("原卷", original), ("故障", incident), ("修复", fixed)):
            print(f"{name}　判对 {sum(scores)}/96　有分差 {different(scores)}/48 组")
        print("额外检查")
        passed = 0
        for text, target, expected in GUARDS:
            before = marks(text, target, scorer)[0]
            after = repaired(text, target)
            print(f"{text}　标准 {target}　原判 {before}　修复 {after}　预期 {expected}")
            passed += int(after == expected)
        print(f"逐份对照原卷　差异 {sum(a != b for a, b in zip(original, fixed))}/96　额外样本 {passed}/5 通过")
        if scorer:
            print("原始判分和故障重放均已对照 verl c147f56。修复是本练习的候选变更。")
        if fixed != original or passed != len(GUARDS):
            raise ValueError("未通过回归检查，保留旧版并进一步排查")
    except (ValueError, OSError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
