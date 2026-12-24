"""Offline regression checks for the downloadable CPU project."""
import json
import math
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

LABS = Path(__file__).resolve().parent / "static" / "labs"
sys.dont_write_bytecode = True
sys.path.insert(0, str(LABS))
import verl_project as lab


def read(folder, name):
    return json.loads((folder / name).read_text(encoding="utf-8"))


def cli(*args, success=True):
    result = subprocess.run([sys.executable, "-X", "utf8", LABS / "verl_project.py", *args],
                            capture_output=True, text=True, encoding="utf-8", timeout=20)
    if (result.returncode == 0) != success or "Traceback" in result.stderr:
        raise AssertionError((result.returncode, result.stdout, result.stderr))
    return result.stdout if success else result.stderr


class ProjectTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name)
        cls.out = cls.root / "full"
        cls.text = cli("--out", cls.out)
        cls.report = read(cls.out, "report.json")

    def test_training(self):
        report = self.report
        self.assertEqual(report["schema"], "shanhe.pairs.v1")
        self.assertEqual((report["steps"], report["attempts"]), (6, 96))
        self.assertEqual(report["evaluation"], {"before": 9, "after": 15, "total": 16})
        self.assertEqual([row["correct"] for row in report["history"]], [9, 9, 12, 12, 11, 13])
        self.assertEqual([row["signal_groups"] for row in report["history"]], [5, 1, 4, 2, 3, 1])
        self.assertAlmostEqual(report["probability"], 0.8044293678620733)
        self.assertIn("80.44%", self.text)
        self.assertIn("15", (self.out / "report.md").read_text(encoding="utf-8"))
        self.assertFalse({lab.pair(i) for i in range(48)} &
                         {lab.pair(i) for i in range(1000, 1016)})

    def test_receipts(self):
        self.assertEqual(self.report["incident"], dict(expected=16, received=16, unique=15,
                         recovered=16, duplicate=["A:2:0:1"], missing=["B:2:0:1"]))
        events = [json.loads(line) for line in (self.out / "events.jsonl").read_text().splitlines()]
        first = [e for e in events if e["step"] == 1]
        recovered = [e for e in first if e["event"] == "recovered"]
        self.assertEqual([(e["key"], e["value"]) for e in recovered], [("B:2:0:1", 68)])
        for kind in ("dispatch", "answer"):
            keys = [e["key"] for e in events if e["event"] == kind]
            self.assertEqual(len(keys), 96)
            self.assertEqual(len(set(keys)), 96)
        answers = [e["output"] for e in first if e["event"] == "answer"]
        self.assertEqual(answers[:2], ["#### 68", "#### 69"])

    def test_no_guessing(self):
        expected = {"A:2:0:1": 68, "B:2:0:1": 68}
        rows = list(expected.items())
        self.assertEqual(lab.reconcile(expected, rows * 3, {})[0], expected)
        self.assertEqual(lab.reconcile(expected, rows[::-1], {})[0], expected)
        for faulty in (rows[:1], rows + [("A:2:0:1", 69)], rows + [("A:2:0:2", 68)],
                       rows + [("A:2:0:1", None)]):
            with self.assertRaises(ValueError):
                lab.reconcile(expected, faulty, {})

    def test_gradient(self):
        self.assertEqual(lab.advantages([1, 1]), [0.0, 0.0])
        self.assertEqual(lab.advantages([0, 0]), [0.0, 0.0])
        pos, neg = lab.advantages([1, 0])
        self.assertAlmostEqual(pos, .5 / (math.sqrt(.5) + 1e-6))
        self.assertEqual(pos, -neg)
        # One copy and one offset contribute pos * (1 - p) + neg * (0 - p).
        for row in self.report["history"]:
            self.assertAlmostEqual(row["gradient"], pos * row["signal_groups"] / 16)

    def test_restart(self):
        half, rest = self.root / "half", self.root / "rest"
        cli("--out", half, "--stop-after", "3")
        self.assertEqual(read(half, "report.json")["steps"], 3)
        cli("--out", rest, "--resume", half / "checkpoint.json")
        self.assertEqual(read(rest, "report.json"), self.report)
        self.assertEqual((half / "events.jsonl").read_bytes() + (rest / "events.jsonl").read_bytes(),
                         (self.out / "events.jsonl").read_bytes())
        self.assertEqual(read(rest, "checkpoint.json"), read(self.out, "checkpoint.json"))

    def test_inputs(self):
        self.assertIn("--resume", cli("--help"))
        cli("--out", self.out, success=False)
        self.assertEqual(read(self.out, "report.json"), self.report)
        dest = self.root / "rejected"
        cli("--out", dest, "--stop-after", "7", success=False)
        cli("--out", dest, "--resume", self.out / "report.json", success=False)
        cli("--out", dest, "--resume", self.out / "checkpoint.json", success=False)
        state = read(self.out, "checkpoint.json")
        broken = self.root / "invalid.json"
        for change in ({"z": -1}, {"incident": {"recovered": 16}}):
            broken.write_text(json.dumps(state | change), encoding="utf-8")
            cli("--out", dest, "--resume", broken, success=False)
        self.assertFalse(dest.exists())

    def test_timing(self):
        measurements = read(self.out, "benchmark.json")
        self.assertEqual(measurements["unit"], "us/batch")
        for method in ("scan", "indexed"):
            self.assertEqual(len(measurements["samples"][method]), 6)
            self.assertGreater(measurements["median"][method], 0)
        # Timing values vary. Demand identical results instead of a speedup.
        rows = [("a", 1), ("b", 0), ("c", 8)]
        for method in (lab.scan, lab.indexed):
            self.assertEqual(method(["b", "c", "a"], rows), [0, 8, 1])


if __name__ == "__main__":
    unittest.main()
