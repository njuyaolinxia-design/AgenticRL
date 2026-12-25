# 问道 AI Infra · 用 verl 训练一个加法助手

[网页讲解和验收](https://njuyaolinxia-design.github.io/ai-infra-wendao/projects/verl/) · [完整双卡实验](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/advanced/capstone/)

## 在普通电脑上跑一遍

打开终端，进入解压出的 pairs 目录。使用 Python 3.10 或更新版本，Windows 可把 python3 换成 py。不需要第三方依赖。

```bash
python3 verl_project.py --out ./pairs-cpu
```

这个教学策略选择照抄工具结果或多报 1。它更新一个参数，不运行大语言模型。打开 pairs-cpu/report.md 查看六步更新。照抄概率应从 50.00% 变为 80.44%。在 events.jsonl 中查找 A:2:0:1 与 B:2:0:1，追踪重复和缺失。网页的电脑实验区可以在本地读取 report.json 检查默认结果。

```bash
python3 verl_project.py --out ./half --stop-after 3
python3 verl_project.py --out ./continued --resume ./half/checkpoint.json
```

每次都用新目录。对照两份完整报告的每步更新和留出集，实际计时会有波动。脚本测的是本机的回执查询耗时，网页的生成调度对照使用教学数据，两者不能互相替代。

## 接入真实 verl

保留 arith_tool.py、prepare_pairs.py 和 run_pairs.sh 在同一文件夹。启动前依次阅读双卡实验的环境、费用和隔离要求。从 pairs 的父目录运行以下命令进行 CPU 预检。

```bash
LAB="$PWD/pairs"
git clone --filter=blob:none https://github.com/verl-project/verl.git verl-pairs
cd verl-pairs
git checkout --detach c147f560992eda47e4b599f20d536b63c51d23a4
bash "$LAB/run_pairs.sh" check
```

真实训练需 Linux 双 NVIDIA GPU、Python 3.10–3.12、Bash 4.4+、uv、Docker 和适配的驱动。按双卡教程完成数据准备和工具探针，再从仓库根目录执行 baseline、profile、variant。第 2–5 步共 64 次尝试，采集轮不参与耗时对照。检查日志和模型文件后，还要验证工具调用确实发生、检查点能重新载入。没有实测结果前不要声称模型能力或硬件性能得到提升。
