import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory

# 单道题，单一版本。只有采样和判分都完成，才写入 done。
with TemporaryDirectory() as tmp:
    path = Path(tmp) / "results.db"
    db = sqlite3.connect(path)
    db.execute("CREATE TABLE done (id TEXT PRIMARY KEY, score INTEGER NOT NULL)")
    db.executemany("INSERT INTO done VALUES (?, ?)", [("A", 1), ("C", 0)])
    db.commit()
    db.close()  # 关闭连接，模拟重启后重新打开

    db = sqlite3.connect(path)
    # 收到重复回执，按同一尝试编号去重，再核对内容。
    key, score = "A", 1
    db.execute("INSERT INTO done VALUES (?, ?) ON CONFLICT(id) DO NOTHING",
               (key, score))
    done = dict(db.execute("SELECT id, score FROM done ORDER BY id"))
    if done[key] != score:
        db.rollback()
        db.close()
        raise ValueError("同一尝试出现矛盾分数")
    db.commit()
    db.close()
    print("已完成", done)
    print("待核查", sorted(set("ABCD") - set(done)))

# 运行输出
# 已完成 {'A': 1, 'C': 0}
# 待核查 ['B', 'D']
