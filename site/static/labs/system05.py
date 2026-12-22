# 假设候选副本始终健康，各自只从 v7 切到 v8 一次。
ready_at = {"甲": 2, "乙": 5}
target = 8
# 请求号、开始生成的秒数、副本、执行端实报版本
starts = [("r1", 3, "甲", 8), ("r2", 3, "乙", 7),
          ("r3", 6, "乙", 7), ("r4", 6, "甲", None)]

for req, t, replica, actual in starts:
    if replica not in ready_at or t < ready_at[replica]:
        reason = "路由过早或无就绪记录"
    elif actual is None:
        reason = "执行端未记录版本"
    elif actual != target:
        reason = "就绪后仍用错版本"
    else:
        reason = "通过"
    print(req, reason)

# 运行输出
# r1 通过
# r2 路由过早或无就绪记录
# r3 就绪后仍用错版本
# r4 执行端未记录版本
