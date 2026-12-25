"""问道 AI Infra · 竹隐林。Python 3.10+，只用标准库，无须安装 verl。

python3 verl_mission.py
python3 verl_mission.py --case 1 --answers 1 2 1
python3 verl_mission.py --check
python3 verl_mission.py --source core_algos.py --compare my_try.py
python3 verl_mission.py --source core_algos.py

最后一条命令只读取锁定版文件，在当前目录另存一份练习版。
不导入上游代码，不执行训练，不替换任何原有文件。
"""

import argparse
import ast
import hashlib
import math
from pathlib import Path
from statistics import pstdev, stdev

REVISION = "c147f560992eda47e4b599f20d536b63c51d23a4"
SOURCE_SHA256 = "32b9715a7b5f1c467b9bb1fcbc6fe7ad9054a0b6b074ed9eaf5094a9ba8afe28"
FUNCTION = "compute_grpo_outcome_advantage"
OUTPUT = Path("core_algos_lesson.py")

# 每组至少两份。每份只有一个有效动作，默认启用优势标准化。
# 依次为分数、是否打开新开关、三个候选补丁的排列顺序。
CASES = [
    ([1, 1, 0, 0], True, [0, 1, 2]),
    ([1, 0, 0], False, [2, 0, 1]),
    ([2, 2, 0, 0, 0], True, [1, 2, 0]),
    ([3, 1, 1, 1], True, [0, 1, 2]),
    ([2, 0, 2, 0, 2, 0], False, [1, 2, 0]),
    ([1, 0], True, [2, 1, 0]),
    ([5, 2, 1, 0, 0], False, [0, 1, 2]),
    ([2, 1, 0, 1, 2, 0], True, [0, 2, 1]),
    ([4, 0, 2, 0], False, [2, 1, 0]),
]


def advantages(scores, population_std=False):
    """复算一组完整分数。默认用样本标准差，打开开关改用总体标准差。"""
    if len(scores) < 2 or not all(math.isfinite(r) for r in scores):
        raise ValueError("请提供至少两份有效分数")
    mean = sum(scores) / len(scores)
    std = pstdev(scores) if population_std else stdev(scores)
    return [(score - mean) / (std + 1e-6) for score in scores]


def solution(case):
    scores, enabled, order = case
    correction = 0 if enabled else 1
    return correction, len(scores) - correction, order.index(2) + 1


def compare(case, answers):
    scores, enabled, order = case
    old = advantages(scores)[0]
    new = advantages(scores, True)[0]
    logs = [(old, old), (new, new), (old, new)]
    print("分数", scores, "新开关", "打开" if enabled else "关闭")
    print("补丁编号   默认   打开开关")
    for number, index in enumerate(order, 1):
        off, on = logs[index]
        print(f"    {number}     {off:.3f}   {on:.3f}")
    correction, divisor, patch = solution(case)
    print(f"校正量 {correction}，分母 {divisor}，通过两项检查的补丁是 {patch} 号。")
    if answers is not None:
        if tuple(answers) != (correction, divisor, patch):
            print("请再核对两列。")
            return 1
        print("验收通过。")
    return 0


def update_function(text):
    """限定到普通 GRPO 函数，防止误改文件里其他重名表达式。"""
    tree = ast.parse(text)
    target, = (node for node in tree.body
               if isinstance(node, ast.FunctionDef) and node.name == FUNCTION)
    lines = text.splitlines(keepends=True)
    start, end = target.lineno - 1, target.end_lineno
    block = "".join(lines[start:end])
    before = "torch.std(scores_tensor)"
    after = "torch.std(scores_tensor, correction=0 if population_std else 1)"
    position = "\n) ->"
    if block.count(before) != 1 or block.count(position) != 1:
        raise ValueError("没有找到唯一改动位置")
    # 保留原来的位置参数。新参数必须按名字传递。
    new = block.replace(position, "\n    *,\n    population_std: bool = False," + position)
    new = new.replace(before, after)
    note = "# Lesson copy: optional population standard deviation for GRPO.\n"
    result = note + "".join(lines[:start]) + new + "".join(lines[end:])
    compile(result, str(OUTPUT), "exec")  # 只检查能否编译，不执行
    return result


def process_source(path, candidate):
    text = path.read_text(encoding="utf-8")  # Windows 换行也转换成 LF
    if hashlib.sha256(text.encode()).hexdigest() != SOURCE_SHA256:
        raise ValueError(f"文件与固定版 {REVISION[:7]} 不符，请重新下载 core_algos.py 原文")
    result = update_function(text)
    if candidate is not None:
        compare_copy(result, candidate.read_text(encoding="utf-8"))
        print("通过。你的程序结构与参考修改一致。没有执行任何源文件。")
        return
    with OUTPUT.open("x", encoding="utf-8", newline="\n") as file:
        file.write(result)
    print(f"已核对原文并通过语法检查。新文件 {OUTPUT}。")
    print("未运行 PyTorch 或 verl。原文件保持不变。")


def compare_copy(expected, actual):
    """比较语法树，空行、注释和换行差异不影响结果。"""
    compile(actual, "<练习版>", "exec")
    if ast.dump(ast.parse(expected)) == ast.dump(ast.parse(actual)):
        return
    if "population_std" not in actual:
        raise ValueError("没有找到新参数 population_std。请确认选择了你手写的副本。")
    raise ValueError("程序结构与参考修改不同。请检查参数前的 *、默认值和 correction 表达式，再用编辑器对照。")


def check():
    values = [1, 1, 0, 0]
    if round(advantages(values)[0], 3) != 0.866 or round(advantages(values, True)[0], 3) != 1:
        raise ValueError("请先检查四份答卷的标准差")
    for scores, _, _ in CASES + [([2, 2, 2], False, [])]:
        for enabled in (False, True):
            data = advantages(scores, enabled)
            divisor = len(scores) - (0 if enabled else 1)
            mean = sum(scores) / len(scores)
            std = math.sqrt(sum((v - mean) ** 2 for v in scores) / divisor)
            for score, value in zip(scores, data):
                if not math.isclose(value, (score - mean) / (std + 1e-6), abs_tol=1e-10):
                    raise ValueError(f"数值不符，检查分数 {scores}")
    print("10 组分数均已复算，两种标准差都通过检查。")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--case", type=int, choices=range(len(CASES)), default=0)
    parser.add_argument("--answers", type=int, nargs=3, metavar=("校正量", "分母", "补丁编号"))
    parser.add_argument("--source", type=Path, help="固定版本 core_algos.py 原文的路径")
    parser.add_argument("--compare", type=Path, help="只核对你的练习副本，须同时提供 --source")
    parser.add_argument("--check", action="store_true", help="用两种方法复算标准差")
    args = parser.parse_args()
    if args.compare and not args.source:
        parser.error("核对手写练习时还需指定 --source core_algos.py")
    try:
        if args.check:
            check()
        if args.source:
            process_source(args.source, args.compare)
        if not (args.check or args.source) or args.answers is not None:
            return compare(CASES[args.case], args.answers)
    except FileExistsError:
        parser.error(f"{OUTPUT} 已存在。请先换到空目录，原文件没有被覆盖。")
    except (OSError, ValueError, SyntaxError) as error:
        parser.error(str(error))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
