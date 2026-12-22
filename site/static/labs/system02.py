from statistics import mean, stdev

# 同一题。四列依次为题号、尝试编号、奖励和回答掩码。
rows = [
    ("add", "A", 1, [1, 1, 1, 0, 0, 0, 0, 1, 1]),
    ("add", "B", 1, [1, 1, 1]),
    ("add", "C", 0, [1, 1]),
    ("add", "D", 0, [1, 1]),
]
keys = sorted((q, key) for q, key, _, _ in rows)
if keys != [("add", key) for key in "ABCD"]:
    raise ValueError("尝试重复、缺失或混入了其他题")
for _, _, r, mask in rows:
    if r not in (0, 1) or not any(mask) or not set(mask) <= {0, 1}:
        raise ValueError("奖励未判定或掩码不合规")

scores = [r for _, _, r, _ in rows]
mu, sd = mean(scores), stdev(scores)
print(f"均值 {mu:.3f}  样本标准差 {sd:.3f}")
for _, key, r, mask in rows:
    advantage = (r - mu) / (sd + 1e-6)
    values = [round(advantage, 3) if bit else 0 for bit in mask]
    print(key, "有效词元", sum(mask), "优势", values)

# 运行输出
# 均值 0.500  样本标准差 0.577
# A 有效词元 5 优势 [0.866, 0.866, 0.866, 0, 0, 0, 0, 0.866, 0.866]
# B 有效词元 3 优势 [0.866, 0.866, 0.866]
# C 有效词元 2 优势 [-0.866, -0.866]
# D 有效词元 2 优势 [-0.866, -0.866]
