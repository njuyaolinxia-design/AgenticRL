# 假设即将做第 8 步更新。每一项表示一次生成所用的版本。
global_steps = 8
current = global_steps - 1
versions = {"A": [7], "B": [6, 7], "C": [5, 7], "D": [6]}
limit = 1

held = []
for key, used in versions.items():
    if not used or max(used) > current:
        raise ValueError(f"{key} 需要核查版本记录")
    freshest = current - max(used)
    worst = current - min(used)
    span = max(used) - min(used) + 1
    print(key, "最小版本差", freshest, "最大版本差", worst, "跨度", span)
    if worst > limit:
        held.append(key)

print("超限", held)
print("整组去向", "暂缓，核查超限记录" if held else "交给训练端")

# 运行输出
# A 最小版本差 0 最大版本差 0 跨度 1
# B 最小版本差 0 最大版本差 1 跨度 2
# C 最小版本差 0 最大版本差 2 跨度 3
# D 最小版本差 1 最大版本差 1 跨度 1
# 超限 ['C']
# 整组去向 暂缓，核查超限记录
