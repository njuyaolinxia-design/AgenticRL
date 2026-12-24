"""Create a synthetic addition task in verl's parquet format."""
from pathlib import Path
import argparse
import json
import math
import re
import runpy
import sys


def rows(split, start, count):
    for i in range(start, start + count):
        a, b = 17 + 3 * i, 51 + (i * 17) % 97
        prompt = (f"Use add_pair exactly once to calculate {a} + {b}. "
                  "Read its response and finish with #### followed by a space and the sum.")
        yield {"data_source": "academy/add_pair", "agent_name": "tool_agent",
               "prompt": [{"role": "user", "content": prompt}],
               "ability": "math",
               "reward_model": {"style": "rule", "ground_truth": str(a + b)},
               "extra_info": {"split": split, "index": i}}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check_source(root):
    # Both pinned files depend only on the standard library.
    score = runpy.run_path(str(root / "verl/experimental/reward_loop/reward_score/gsm8k.py"))["compute_score"]
    labels = [score(text, "68") for text in ("#### 68", "#### 67", "68")]
    require(labels == [1, 0, 0], "Unexpected GSM8K reward")
    keys = runpy.run_path(str(root / "verl/trainer/ppo/v1/tq_schema.py"))
    key = keys["trajectory_key"]("prompt", 1, 0)
    require(keys["parse_trajectory_key"](key) == ("prompt", 1, 0), "Unexpected trajectory ID")
    print("GSM8K scores 1/0/0, key", key)


def check_args(mode):
    """Read the upstream launcher's NUL-separated argv, captured by run_pairs.sh."""
    argv = sys.stdin.buffer.read().decode().split("\0")
    require(argv[:10] == ["run", "--frozen", "--all-packages", "--extra", "vllm", "--extra",
                          "fsdp", "python3", "-m", "verl.trainer.main_ppo"], "Unexpected uv arguments")
    opts = dict(item.split("=", 1) for item in argv[10:] if "=" in item)
    rollout = "actor_rollout_ref.rollout."
    expected = {
        "algorithm.adv_estimator": "grpo", "data.train_batch_size": "8",
        "trainer.n_gpus_per_node": "2", "trainer.nnodes": "1",
        "trainer.total_training_steps": "6", "trainer.test_freq": "6", "trainer.save_freq": "6",
        "trainer.logger": "[console]", "data.shuffle": "False", "reward.preset": "gsm8k",
        rollout + "name": "vllm", rollout + "n": "2", rollout + "val_kwargs.n": "1",
        rollout + "multi_turn.enable": "True", rollout + "agent.default_agent_loop": "tool_agent",
        rollout + "max_num_batched_tokens": "4096" if mode == "variant" else "8192",
    }
    if mode == "profile":
        expected.update({"global_profiler.tool": "nsys", "global_profiler.steps": "[2]",
                         "actor_rollout_ref.actor.profiler.ranks": "[0]"})
    for key, value in expected.items():
        require(opts.get(key) == value, f"{mode} expected {key}={value}")
    require(opts.get(rollout + "multi_turn.function_tool_path") == str(Path(__file__).with_name("arith_tool.py")),
            f"{mode} tool path mismatch")
    print(mode, "argv OK")


def inspect_batch(path, step, repeats):
    """tool_agent returns one trajectory per session in this pinned configuration."""
    groups = {}
    with path.open(encoding="utf-8") as stream:
        for line_no, line in enumerate(stream, 1):
            row = json.loads(line)
            where = f"{path}:{line_no}"
            require(isinstance(row, dict) and row.get("step") == step, f"{where} step mismatch")
            uid = row.get("uid")
            match = isinstance(uid, str) and re.fullmatch(r"([^_]+)_([01])_0", uid)
            require(match, f"{where} invalid uid")
            prompt, session = match.groups()
            group = groups.setdefault(prompt, {})
            require(session not in group, f"{where} duplicate uid {uid}")
            value = row.get("score")
            require(type(value) in (int, float) and value in (0, 1), f"{where} missing or invalid score")
            require(isinstance(row.get("output"), str), f"{where} missing output")
            group[session] = int(value)
    require(len(groups) == 16 // repeats, f"{path} unexpected number of prompts")
    for prompt, group in groups.items():
        require(set(group) == set("01"[:repeats]), f"{path} incomplete group {prompt}")
    return sum(sum(g.values()) for g in groups.values()), sum(len(set(g.values())) > 1 for g in groups.values())


def audit(root):
    """Check metadata and shard presence only. Never deserialize a checkpoint."""
    tag = (root / "mode.txt").read_text().strip()
    require(tag in ("baseline", "variant", "profile"), "Unknown run type")
    model = root / "model"
    checkpoint = model / "global_step_6"
    require((model / "latest_checkpointed_iteration.txt").read_text().strip() == "6", "Missing step 6 marker")
    files = [checkpoint / "data.pt"]
    files.extend(checkpoint / "actor" / f"{part}_world_size_2_rank_{rank}.pt"
                 for part in ("model", "optim", "extra_state") for rank in (0, 1))
    for file in files:
        require(file.is_file() and file.stat().st_size, f"Missing or empty {file}")
    times = {}
    with (root / "training.log").open(encoding="utf-8", errors="replace") as stream:
        for line in stream:
            # LocalLogger emits "step:2 - ... - timing_s/step:... - ...".
            match = re.search(r"\bstep:(\d+) - ", line)
            if not match or "timing_s/step:" not in line:
                continue
            step = int(match.group(1))
            require(step not in times, f"Duplicate step {step} in training.log")
            elapsed = float(line.split("timing_s/step:", 1)[1].split()[0])
            require(math.isfinite(elapsed) and elapsed > 0, f"Invalid timing at step {step}")
            require("timing_s/update_actor:" in line, f"Missing actor update at step {step}")
            times[step] = elapsed
    require(set(times) == set(range(1, 7)), "Need steps 1-6 in training.log")
    batches = [inspect_batch(root / "rollout" / f"{s}.jsonl", s, 2) for s in range(1, 7)]
    validation, _ = inspect_batch(root / "validation" / "6.jsonl", 6, 1)
    print(f"{tag} | 六步 96 条 | 组内有分差 {sum(n for _, n in batches)}/48 | 验证得分 {validation}/16")
    seconds = sum(times[s] for s in range(2, 6))
    if tag == "profile":
        print("采集轮只定位瓶颈，不参加计时对照。")
    else:
        print(f"第 2–5 步 64 条 / {seconds:.3f} 秒 = {64 / seconds:.3f} 条/秒")
    print("文件与编号检查通过。工具是否调用成功、分片能否重载仍需验证。")


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--out", type=Path)
    mode.add_argument("--audit", type=Path)
    mode.add_argument("--check-source", type=Path)
    mode.add_argument("--check-args", choices=("baseline", "variant", "profile"))
    args = parser.parse_args()
    if args.audit:
        return audit(args.audit)
    if args.check_args:
        return check_args(args.check_args)
    train = list(rows("train", 0, 96))
    val = list(rows("test", 1000, 16))
    require(len({x["prompt"][0]["content"] for x in train + val}) == 112, "Overlapping prompts")
    print("train", len(train), "test", len(val), "first", train[0]["reward_model"]["ground_truth"])
    if args.check_source:
        check_source(args.check_source)
    if args.out:
        from datasets import Dataset
        args.out.mkdir(parents=True, exist_ok=False)
        for split, data in (("train", train), ("test", val)):
            Dataset.from_list(data).to_parquet(str(args.out / (split + ".parquet")))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        raise SystemExit(f"pairs: {error}")
