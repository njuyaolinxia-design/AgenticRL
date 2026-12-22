"""Run the small, offline course examples. No containers, model downloads or accelerators."""
from pathlib import Path
import subprocess
import sys
import unittest

LABS = Path(__file__).resolve().parent / "static" / "labs"


def run(name, *args):
    return subprocess.check_output(
        [sys.executable, "-X", "utf8", str(LABS / name), *args],
        text=True, encoding="utf-8", timeout=20
    ).strip()


class LabTests(unittest.TestCase):
    def test_transcripts(self):
        for i in range(1, 7):
            name = f"system{i:02}.py"
            with self.subTest(name=name):
                transcript = (LABS / name).read_text(encoding="utf-8").split("# 运行输出\n")[1]
                expected = "\n".join(line.removeprefix("# ") for line in transcript.splitlines())
                self.assertEqual(run(name), expected.strip())

    def test_arithmetic(self):
        self.assertIn("3 rejections", run("arith_tool.py", "--check"))
        self.assertIn("train 96 test 16 first 68", run("prepare_pairs.py"))

    def test_sign_and_resume(self):
        self.assertIn("22026.5", run("ratios.py"))
        summary = run("resume.py")
        self.assertIn("完全一致 True", summary)
        self.assertEqual(summary.count("完全一致 False"), 2)

    def test_routes(self):
        self.assertIn("0.35 0.45 0.875 远岸", run("crossing.py"))
        self.assertTrue(run("crossing.py", "--greedy").endswith("近岸"))


if __name__ == "__main__":
    unittest.main()
