"""Offline smoke tests for the downloadable boat lab. Run with python3 check-boat.py."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

LAB = Path(__file__).resolve().parent / "static" / "labs" / "boat"
sys.dont_write_bytecode = True
sys.path.insert(0, str(LAB))
import boat


def command(*args, cwd, success=True):
    result = subprocess.run(
        [sys.executable, "-B", "-X", "utf8", *args], cwd=cwd, capture_output=True,
        text=True, encoding="utf-8", timeout=20
    )
    if success != (result.returncode == 0):
        raise AssertionError((result.returncode, result.stdout, result.stderr))
    return result.stdout if success else result.stderr


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def events(directory):
    with (directory / "events.jsonl").open(encoding="utf-8") as stream:
        return [json.loads(line) for line in stream]


class BoatTest(unittest.TestCase):
    def test_learning_direction(self):
        start = boat.initial()
        tasks = boat.sample(1, 0, start["weights"])
        batch = boat.judge(tasks, boat.REFERENCE, 16)
        self.assertEqual(boat.judge(tasks, boat.REFERENCE, 1), batch)
        self.assertEqual(boat.update(start["weights"], batch, boat.REFERENCE),
                         {"礁石": 0.25, "开阔": -0.25})
        self.assertEqual(boat.gradient("直行", 0.5, -1), 0.5)
        self.assertEqual(boat.gradient("绕行", 0.5, -1), -0.5)

    def test_do_not_guess(self):
        rows = boat.judge(boat.sample(3, 2, boat.initial()["weights"]), boat.REFERENCE, 16)
        archive = {r["id"]: r for r in rows}
        with self.assertRaisesRegex(ValueError, "同号回执冲突"):
            boat.audit(rows + [dict(rows[0], reward=-rows[0]["reward"])], 3)
        with self.assertRaisesRegex(ValueError, "编号或版本不合法"):
            boat.audit([dict(rows[0], id="B03-99")], 3)
        with self.assertRaisesRegex(ValueError, "内容与原件不符"):
            boat.reconcile([dict(rows[0], reward=-rows[0]["reward"]), *rows[1:]],
                           3, archive, boat.REFERENCE)
        archive.pop("B03-02")
        with self.assertRaisesRegex(ValueError, "暂停更新 B03-02"):
            boat.reconcile([rows[0], *rows[2:]], 3, archive, boat.REFERENCE)

    def test_failure_resume_and_benchmark(self):
        script = str(LAB / "boat.py")
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            run = folder / "run"
            command(script, cwd=tmp)
            report = read(run / "report.json")
            self.assertEqual(report["schema"], "wendao.boat.v1")
            self.assertEqual([report[k] for k in ["steps", "batch", "version", "accepted",
                             "eval_size", "before", "after"]], [8, 16, 8, 128, 256, 136, 220])
            self.assertTrue(report["repaired"] and report["resume_equal"])
            self.assertFalse(report["exercise_passed"])
            self.assertEqual(report["faults"], dict(duplicate="B03-01", missing="B03-02",
                                                     stale="B03-03"))
            timings = report["benchmark"]
            self.assertTrue(timings["same_result"])
            self.assertEqual(timings["count"], 128)
            for method in ("baseline_ms", "optimized_ms"):
                self.assertEqual(len(timings[method]), 3)
                self.assertTrue(all(t > 0 for t in timings[method]))
            self.assertIn("已存在", command(script, cwd=tmp, success=False))
            self.assertEqual(read(run / "report.json"), report)

            trace = events(run)
            self.assertEqual([e["hits"] for e in trace if e["event"] == "updated"],
                             [10, 8, 11, 11, 14, 8, 14, 14])
            recovered = [e for e in trace if e["event"] == "restored"]
            self.assertEqual([e["id"] for e in recovered], ["B03-02", "B03-03"])
            self.assertTrue(all(e["version"] == 2 for e in recovered))
            diagnosis = command(script, "--inspect", "run/events.jsonl", cwd=tmp)
            self.assertIn("第 3 批应收 v2，收到 16 行，15 个不同编号", diagnosis)
            self.assertIn("重复 B03-01 · 缺失 B03-02 · 过期 B03-03", diagnosis)

            resume = (script, "--resume", "run/checkpoint.json", "--out")
            command(*resume, "again", cwd=tmp)
            self.assertEqual(events(folder / "again"), [e for e in trace if e["step"] > 4])
            state = read(run / "checkpoint.json")
            state["weights"]["礁石"] = 0.0
            (run / "checkpoint.json").write_text(json.dumps(state), encoding="utf-8")
            self.assertIn("参考记录不符", command(*resume, "bad", cwd=tmp, success=False))
            self.assertFalse((folder / "bad/report.json").exists())

    def test_practice_starts_incomplete_then_trains(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            shutil.copyfile(LAB / "boat.py", folder / "boat.py")
            script = folder / "practice.py"
            shutil.copyfile(LAB / "practice.py", script)
            self.assertIn("my_reward", command("practice.py", cwd=tmp, success=False))
            self.assertFalse((folder / "practice-run").exists())
            source = script.read_text(encoding="utf-8")
            for line in [
                'return 1 if (scene == "礁石") == (action == "绕行") else -1',
                "return version == expected",
                'return score * ((1 if action == "绕行" else 0) - p)',
            ]:
                source = source.replace("return None", line, 1)
            script.write_text(source, encoding="utf-8")
            self.assertIn("11 个小测试", command("practice.py", cwd=tmp))
            report = read(folder / "practice-run/report.json")
            self.assertTrue(report["exercise_passed"])
            self.assertEqual(report["after"], 220)

    def test_assemble_stops_before_update(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            shutil.copyfile(LAB / "boat.py", folder / "boat.py")
            script = folder / "assemble.py"
            template = (LAB / "assemble.py").read_text(encoding="utf-8")
            script.write_text(template, encoding="utf-8")
            self.assertIn("先补齐", command("assemble.py", cwd=tmp, success=False))
            for level in ("1", "2", "3"):
                self.assertTrue(command("assemble.py", "--hint", level, cwd=tmp).strip())
            answer = """    rules = boat.REFERENCE
    tasks = boat.sample(step, step - 1, weights)
    rows, archive = deliver(boat.judge(tasks, rules, boat.BATCH))
    batch, issues = boat.reconcile(rows, step, archive, rules)
    return boat.update(weights, batch, rules), batch"""
            def solve(code):
                before, marker, after = template.partition("    raise NotImplementedError")
                self.assertTrue(marker)
                script.write_text(before + code + "\n" + after.split("\n", 1)[1], encoding="utf-8")

            solve(answer.replace("step - 1", "step"))
            self.assertIn("采样版本", command("assemble.py", cwd=tmp, success=False))
            solve(answer.replace("    batch, issues", "    boat.update(weights, rows, rules)\n    batch, issues"))
            self.assertIn("先核账再更新", command("assemble.py", cwd=tmp, success=False))
            solve(answer)
            success = command("assemble.py", cwd=tmp)
            for marker in ("缺原件时已停止更新", "冲突时已停止更新", "独立组装通过 · v8 · 128 条 · 断点续训一致"):
                self.assertIn(marker, success)
            self.assertFalse(list(folder.rglob("report.json")))


if __name__ == "__main__":
    unittest.main()
