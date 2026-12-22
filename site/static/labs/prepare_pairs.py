"""Create a synthetic addition task in verl's parquet format."""
from pathlib import Path
import argparse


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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    train = list(rows("train", 0, 96))
    val = list(rows("test", 1000, 16))
    assert len({x["prompt"][0]["content"] for x in train + val}) == 112
    print("train", len(train), "test", len(val), "first", train[0]["reward_model"]["ground_truth"])
    if args.out:
        from datasets import Dataset
        args.out.mkdir(parents=True, exist_ok=False)
        for split, data in (("train", train), ("test", val)):
            Dataset.from_list(data).to_parquet(str(args.out / (split + ".parquet")))


if __name__ == "__main__":
    main()
