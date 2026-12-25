"""问道 AI Infra · 只读复判六步 CPU 加法助手日志。Python 3.10+，无需安装依赖。

python3 rescore.py pairs-cpu/events.jsonl
python3 rescore.py half/events.jsonl continued/events.jsonl
python3 rescore.py pairs-cpu/events.jsonl --verl ../verl-pairs

同一份答卷换两种规则，再只去掉开头的 #### 和空格，看看分数怎么变。
"""
import argparse
import hashlib
import json
from pathlib import Path
import re

SCORER = "verl/experimental/reward_loop/reward_score/gsm8k.py"
SHA256 = "497c6e32b708d0bc8803b5a048ca5983de7756eb9c146abdc56e6f5d28767189"
EXAMPLES = ("#### 68", "68", "#### 67", "#### 67。我检查了 68 次。")


def reference(root):
    """只执行与 verl c147f56 的独立评分文件逐字节一致的内容。"""
    source = (root / SCORER).read_bytes()
    if hashlib.sha256(source).hexdigest() != SHA256:
        raise ValueError("评分文件与 verl c147f56 的 SHA256 不一致，已停止")
    scope = {}
    exec(source, scope)
    return scope["compute_score"]


def marks(text, target, scorer=None):
    """对照固定版 GSM8K 的两种取数方法，均按字符串判分。"""
    tail = text[-300:]
    strict = re.findall(r"#### (-?[0-9.,]+)", tail)
    numbers = [n for n in re.findall(r"-?[0-9.,]+", tail) if n != "."]
    result = (int(bool(strict) and strict[-1].replace(",", "") == target),
              int(bool(numbers) and numbers[-1] == target))
    if scorer:
        actual = tuple(scorer(text, target, method=m) for m in ("strict", "flexible"))
        if actual != result:
            raise ValueError("本地判分与指定的 verl 函数不一致")
    return result


def read_pairs(paths):
    # 先按编号收齐原题和最终回答，不按日志行号配对。第一步故意重复的
    # returned 是工具回信，不能当作模型提交了两次最终答案。
    events = {"dispatch": {}, "answer": {}, "updated": {}}
    for path in paths:
        with path.open(encoding="utf-8") as stream:
            for line, raw in enumerate(stream, 1):
                row = json.loads(raw)
                if not isinstance(row, dict) or type(row.get("step")) is not int or not 1 <= row["step"] <= 6:
                    raise ValueError(f"第 {line} 行需要 1 到 6 的训练步号")
                kind, step = row.get("event"), row["step"]
                if kind in ("returned", "recovered", "audit"):
                    continue
                if kind not in ("dispatch", "answer", "updated"):
                    raise ValueError(f"第 {line} 行无法识别事件")
                key = row.get("key") if kind != "updated" else "updated"
                if not isinstance(key, str) or not key:
                    raise ValueError(f"第 {line} 行缺少请求编号")
                if (step, key) in events[kind]:
                    raise ValueError(f"第 {step} 步 {key} 重复出现 {kind}")
                events[kind][step, key] = row

    pairs = []
    for step in range(1, 7):
        prefix = "" if step == 1 else f"S{step}"
        hits = 0
        for i in range(16):
            key = f"{prefix}{chr(65+i)}:2:0:1"
            task = events["dispatch"].get((step, key))
            reply = events["answer"].get((step, key))
            if not task or not reply:
                raise ValueError(f"第 {step} 步 {key} 缺少题目或答卷，请提供完整六步日志")
            a, b = task.get("a"), task.get("b")
            if type(a) is not int or type(b) is not int:
                raise ValueError(f"{key} 的加数无效")
            text, score = reply.get("output"), reply.get("score")
            if not isinstance(text, str) or text not in (f"#### {a+b}", f"#### {a+b+1}"):
                raise ValueError(f"{key} 与加法助手的两种输出不符")
            if type(score) is not int or score != int(text == f"#### {a+b}"):
                raise ValueError(f"{key} 的记录得分与答案不符")
            hits += score
            pairs.append((text, str(a+b)))
        count = events["updated"].get((step, "updated"), {}).get("correct")
        if type(count) is not int or count != hits:
            raise ValueError(f"第 {step} 步缺少更新记录或汇总得分不符")
    if any(len(events[kind]) != 96 for kind in ("dispatch", "answer")):
        raise ValueError("六步应各有 16 份题目和答卷，发现额外编号")
    return pairs


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("logs", nargs="+", type=Path, help="完整六步的一个或多个 events.jsonl")
    parser.add_argument("--verl", type=Path, help="可选，使用固定版 verl 仓库复核")
    args = parser.parse_args()
    try:
        scorer = reference(args.verl) if args.verl else None
        pairs = read_pairs(args.logs)
        print("已按步号和请求号核对 6 步，每步 16 份，共 96 份训练答卷。")
        for label, prefix in (("原始答卷", ""), ("隐藏 ####", "#### ")):
            scores = [marks(text.removeprefix(prefix), target, scorer) for text, target in pairs]
            strict, flexible = map(sum, zip(*scores))
            print(f"{label}　严格 {strict}/96　宽松 {flexible}/96")
        print("只在内存中去掉答案标记，没有训练或改写文件。数字相同，得分也可能变。")
        print("\n另看四份课堂答卷，标准答案是 68。")
        examples = [marks(text, "68", scorer) for text in EXAMPLES]
        for text, (s, f) in zip(EXAMPLES, examples):
            print(f"严格 {s}　宽松 {f}　{text}")
        strict, flexible = map(sum, zip(*examples))
        print(f"课堂合计　严格 {strict}/4　宽松 {flexible}/4")
        print("第 4 份错答 67。宽松规则把检查次数 68 当成了答案，误给了 1 分。")
        if scorer:
            print("所有判分均已对照 verl c147f56 的 GSM8K 函数。")
    except (ValueError, OSError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
