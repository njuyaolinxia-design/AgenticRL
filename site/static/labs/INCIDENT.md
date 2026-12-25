# 问道 AI Infra · 评分异常工单

[网页工单与验收](https://njuyaolinxia-design.github.io/ai-infra-wendao/challenge/?case=signal) · [上游故障报告](https://github.com/verl-project/verl/issues/9205)

解压后在 incident 文件夹打开终端。需要 Python 3.10 或更新版本，只用标准库。Windows 可将 python3 换成 py。

```bash
python3 punctuation.py pairs-events.jsonl
```

日志是综合实战中加法助手的六步 CPU 教学训练输出。尝试把原卷、加标点后的答卷和修复后的答卷逐项比较。脚本只在内存中注入故障，不会改写原件或重新训练。另有五份回归样本，请看看只比总分会错过什么。

如已完成 verl 综合实战，可将命令末尾的文件名换成自己的完整 events.jsonl。若中途存档再恢复，传入两份日志。使用已在本机检出的固定版 verl 可再加一个参数，对照原评分函数。

```bash
python3 punctuation.py pairs-events.jsonl --verl ../verl-pairs
```

源码目录示例为与 incident 同级的 verl-pairs，提交为 c147f560992eda47e4b599f20d536b63c51d23a4。脚本核对评分文件的摘要。句号处理改动仅在本练习内生效。请回到网站提交修复方案，电脑练习不会自动写入手记。
