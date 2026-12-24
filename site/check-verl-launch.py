"""Offline checks for the fixed two-rank pairs recipe. No training or model files needed."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import subprocess
import unittest

SCRIPT = Path(__file__).resolve().parent / "static" / "labs" / "run_pairs.sh"


class Audit(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        actor = self.root / "model" / "global_step_6" / "actor"
        actor.mkdir(parents=True)
        (actor.parent / "data.pt").write_bytes(b"metadata-only")
        (actor.parent.parent / "latest_checkpointed_iteration.txt").write_text("6")
        for part in ("model", "optim", "extra_state"):
            for rank in (0, 1):
                (actor / f"{part}_world_size_2_rank_{rank}.pt").write_bytes(b"placeholder")
        (self.root / "mode.txt").write_text("baseline")
        self.log = self.root / "training.log"
        self.log.write_text("".join(
            f"(TaskRunner pid=4) step:{s} - timing_s/step:{10 if s in (1, 6) else 2} - timing_s/update_actor:0.7\n"
            for s in range(1, 7)))
        for name, steps, n in (("rollout", range(1, 7), 2), ("validation", [6], 1)):
            (self.root / name).mkdir()
            for step in steps:
                (self.root / name / f"{step}.jsonl").write_text("".join(
                    json.dumps({"uid": f"test{i//n}_{i%n}_0", "step": step,
                                "output": "#### 68", "score": i % 2}) + "\n"
                    for i in reversed(range(16))))
        self.file = self.root / "rollout" / "1.jsonl"

    def audit(self, error=None):
        run = subprocess.run(["bash", SCRIPT, "audit", self.root], capture_output=True,
                             text=True, encoding="utf-8", timeout=10)
        if error:
            self.assertNotEqual(run.returncode, 0)
            self.assertIn(error, run.stderr)
        else:
            self.assertEqual(run.returncode, 0, run.stderr)
        return run.stdout

    def test_run_types(self):
        self.assertIn("8.000 条/秒", self.audit())
        (self.root / "mode.txt").write_text("variant")
        self.assertIn("48/48", self.audit())
        (self.root / "mode.txt").write_text("profile")
        self.assertNotIn("条/秒", self.audit())

    def test_hole_hidden_by_duplicate(self):
        rows = self.file.read_text().splitlines(True)
        rows[-1] = rows[0]
        self.file.write_text("".join(rows))
        self.audit("duplicate uid")

    def test_missing_score(self):
        self.file.write_text(self.file.read_text().replace('"score": 1', '"score": null', 1))
        self.audit("invalid score")

    def test_missing_fragment(self):
        (self.root / "model/global_step_6/actor/model_world_size_2_rank_1.pt").unlink()
        self.audit("Missing or empty")

    def test_bad_timing(self):
        self.log.write_text(self.log.read_text().replace("timing_s/step:2", "timing_s/step:0", 1))
        self.audit("Invalid timing")

    def test_no_update(self):
        self.log.write_text(self.log.read_text().replace("timing_s/update_actor", "timing_s/gen"))
        self.audit("Missing actor update")


if __name__ == "__main__":
    unittest.main()
