# 教学记录。三列依次为来源、请求编号和示意词元 ID。
events = [
    ("model", "A-1", [10, 11, 12]),       # 请求测试
    ("tool",  "A-1", [30, 31, 32, 33]),  # 报错
    ("model", None,  [20, 21]),          # 提交修改
]
response_ids, response_mask = [], []
pending, seen = set(), set()
for role, call, ids in events:
    if role == "tool":
        if call not in pending:
            raise ValueError(f"无法配对的工具结果 {call}")
        pending.remove(call)
    elif role == "model":
        if call:
            if call in seen:
                raise ValueError(f"重复的工具请求 {call}")
            seen.add(call)
            pending.add(call)
    else:
        raise ValueError(f"未知来源 {role}")
    response_ids.extend(ids)
    response_mask.extend([int(role == "model")] * len(ids))

if pending:
    raise ValueError("还有工具没有返回")
print("掩码", response_mask)
print("上下文中的回答长度", len(response_ids))
print("模型动作位置数", sum(response_mask))

# 运行输出
# 掩码 [1, 1, 1, 0, 0, 0, 0, 1, 1]
# 上下文中的回答长度 9
# 模型动作位置数 5
