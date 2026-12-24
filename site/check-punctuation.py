"""Challenge 1. Replay the original CPU exercise and test the proposed fix."""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

SITE = Path(__file__).resolve().parent
LABS = SITE / "static" / "labs"
VERL = SITE.parent / "frameworks" / "verl"
sys.dont_write_bytecode = True
sys.path.insert(0, str(LABS))
import punctuation
from rescore import SCORER, read_pairs


def run(script, *args, fail=False):
    result = subprocess.run([sys.executable, "-X", "utf8", LABS / script, *args],
                            text=True, encoding="utf-8", capture_output=True, timeout=20)
    if (result.returncode != 0) != fail or "Traceback" in result.stderr:
        raise AssertionError(result.stdout + result.stderr)
    return result.stderr if fail else result.stdout


class Punctuation(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name)
        run("verl_project.py", "--out", cls.root / "pairs")
        cls.log = cls.root / "pairs" / "events.jsonl"
        cls.raw = cls.log.read_bytes()

    def test_replay(self):
        report = run("punctuation.py", self.log)
        self.assertEqual(self.raw, self.log.read_bytes())
        for line in ("原卷　判对 66/96　有分差 16/48", "故障　判对 31/96　有分差 31/48",
                     "修复　判对 66/96　有分差 16/48", "差异 0/96　额外样本 5/5 通过"):
            self.assertIn(line, report)
        original, incident, fixed = punctuation.replay(read_pairs([self.log]))
        self.assertEqual(original, fixed)
        self.assertEqual(original[4:6], [1, 1])
        self.assertEqual(incident[4:6], [1, 0])
        self.assertEqual(original[::2], incident[::2])
        self.assertEqual(incident[1::2], [0] * 48)

    def test_guards(self):
        for text, target, expected in punctuation.GUARDS + (
            ("#### -3.4.", "-3.4", 1), ("#### 3.1", "31", 0), ("#### -3.", "-3", 1),
            ("#### 68.0", "68", 0), ("#### 68.0.", "68.0", 1), ("68.", "68", 0),
            ("#### 6.8..", "6.8", 0), ("#### 68. " + "船"*300, "68", 0),
        ):
            self.assertEqual(punctuation.repaired(text, target), expected)

    def test_order_and_missing_rows(self):
        rows = self.raw.decode().splitlines()
        half, rest = self.root / "half.jsonl", self.root / "rest.jsonl"
        half.write_text("\n".join(s for s in reversed(rows) if json.loads(s)["step"] <= 3), encoding="utf-8")
        rest.write_text("\n".join(s for s in rows if json.loads(s)["step"] > 3), encoding="utf-8")
        self.assertEqual(run("punctuation.py", self.log), run("punctuation.py", rest, half))
        self.assertIn("完整六步", run("punctuation.py", rest, fail=True))
        self.assertIn("重复", run("punctuation.py", rest, half, rest, fail=True))
        pairs = read_pairs([self.log])
        pairs[1] = ("#### 70", "70")
        with self.assertRaises(ValueError):
            punctuation.replay(pairs)

    @unittest.skipUnless((VERL / SCORER).is_file(), "no local verl checkout")
    def test_pinned_source(self):
        self.assertIn("已对照 verl c147f56", run("punctuation.py", self.log, "--verl", VERL))


if __name__ == "__main__":
    unittest.main()
