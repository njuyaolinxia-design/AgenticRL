"""Read-only rescoring of the original CPU project's logs. No GPU or network."""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

SITE = Path(__file__).resolve().parent
LABS = SITE / "static" / "labs"
VERL = SITE.parent / "frameworks" / "verl"
SCORER = "verl/experimental/reward_loop/reward_score/gsm8k.py"
sys.dont_write_bytecode = True
sys.path.insert(0, str(LABS))
import rescore


def cli(script, *args, fail=False):
    result = subprocess.run([sys.executable, "-X", "utf8", LABS / script, *args],
                            text=True, encoding="utf-8", capture_output=True, timeout=20)
    if (result.returncode != 0) != fail or "Traceback" in result.stderr:
        raise AssertionError(result.stdout + result.stderr)
    return result.stderr if fail else result.stdout


class RescoreTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name)
        cli("verl_project.py", "--out", cls.root / "pairs-cpu")
        cls.log = cls.root / "pairs-cpu/events.jsonl"
        cls.raw = cls.log.read_bytes()
        cls.rows = [json.loads(line) for line in cls.raw.splitlines()]

    def make_log(self, rows):
        path = self.root / "copy.jsonl"
        path.write_text("".join(json.dumps(row) + "\n" for row in rows), encoding="utf-8")
        return path

    def test_replay(self):
        report = cli("rescore.py", self.log)
        for line in ("原始答卷　严格 66/96　宽松 66/96", "隐藏 ####　严格 0/96　宽松 66/96",
                     "课堂合计　严格 1/4　宽松 3/4", "误给了 1 分"):
            self.assertIn(line, report)
        self.assertEqual(cli("rescore.py", self.make_log(reversed(self.rows))), report)
        self.assertEqual(self.log.read_bytes(), self.raw)

    def test_resume(self):
        half, rest = self.root / "half", self.root / "rest"
        cli("verl_project.py", "--out", half, "--stop-after", "3")
        cli("verl_project.py", "--out", rest, "--resume", half / "checkpoint.json")
        a, b = half / "events.jsonl", rest / "events.jsonl"
        self.assertEqual(cli("rescore.py", b, a), cli("rescore.py", self.log))
        self.assertIn("完整六步", cli("rescore.py", b, fail=True))
        self.assertIn("重复", cli("rescore.py", a, a, b, fail=True))

    def test_malformed(self):
        for kind in ("dispatch", "answer", "updated"):
            event = next(r for r in self.rows if r["event"] == kind)
            other = [r for r in self.rows if r is not event]
            changes = {"answer": {"score": 1-event.get("score", 0)},
                       "dispatch": {"step": 2}, "updated": {"correct": 0}}
            for bad in (other, self.rows+[event], other+[event | changes[kind]]):
                with self.assertRaises(ValueError):
                    rescore.read_pairs([self.make_log(bad)])
        first = next(i for i, r in enumerate(self.rows) if r["event"] == "answer")
        broken = self.rows.copy()
        broken[first] = broken[first] | {"score": True}
        self.assertIn("得分", cli("rescore.py", self.make_log(broken), fail=True))
        self.assertIn("额外", cli("rescore.py", self.make_log(self.rows+[self.rows[0] | {"key": "X"}]), fail=True))

    def test_reject_unverified_source(self):
        fake = self.root / "modified"
        path = fake / SCORER
        path.parent.mkdir(parents=True)
        path.write_text("raise RuntimeError('unverified')", encoding="utf-8")
        self.assertIn("SHA256", cli("rescore.py", self.log, "--verl", fake, fail=True))
        self.assertEqual(self.log.read_bytes(), self.raw)

    @unittest.skipUnless((VERL / SCORER).is_file(), "no local verl checkout")
    def test_reference(self):
        self.assertIn("已对照 verl c147f56", cli("rescore.py", self.log, "--verl", VERL))


if __name__ == "__main__":
    unittest.main()
