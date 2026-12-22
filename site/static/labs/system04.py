# 来自 verl c147f56 的 docs/start/quickstart.rst 第 133、134 行。
# 只摘出步号与 6 项计时。也可传入原版 quickstart.rst 的路径。
import sys
from pathlib import Path

logs = [
    ("step:0 - timing/gen:21.470 - timing/ref:4.360"
     " - timing/values:5.800 - timing/adv:0.109"
     " - timing/update_critic:15.664 - timing/update_actor:20.314"),
    ("step:1 - timing/gen:23.020 - timing/ref:4.322"
     " - timing/values:5.953 - timing/adv:0.118"
     " - timing/update_critic:15.646 - timing/update_actor:20.526"),
]
if len(sys.argv) > 1:
    lines = Path(sys.argv[1]).read_text(encoding="utf-8").splitlines()
    logs = lines[132:134]  # 此处只支持上面标注的官方文档版本
    if len(logs) != 2:
        raise ValueError("请核对文档版本")

names = ["gen", "ref", "values", "adv", "update_critic", "update_actor"]
for line in logs:
    fields = dict(x.split(":", 1) for x in line.strip().split(" - "))
    seconds = {k: float(fields["timing/" + k]) for k in names}
    total = sum(seconds.values())
    gen = seconds["gen"]
    faster = total / (total - gen / 2)
    print("步", fields["step"], "六项小计", f"{total:.3f} s")
    print(f"生成占小计 {gen / total:.1%}  串行加速比 {faster:.3f} 倍")

# 运行输出
# 步 0 六项小计 67.717 s
# 生成占小计 31.7%  串行加速比 1.188 倍
# 步 1 六项小计 69.585 s
# 生成占小计 33.1%  串行加速比 1.198 倍
