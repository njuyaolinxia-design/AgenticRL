"""Arithmetic tool for the course. Use --check without Docker, --probe with Docker."""
import argparse
import json
import subprocess
import time
import uuid

# No model-generated source, paths, image names, or commands enter Docker.
PROGRAM = "import sys; print(int(sys.argv[1]) + int(sys.argv[2]))"


def command(a, b, name):
    if any(type(x) is not int or abs(x) > 1000000 for x in (a, b)):
        raise ValueError("expected two integers within ±1000000")
    return ["docker", "run", "--pull=never", "--rm", "--name", name, "--network=none",
            "--read-only", "--cap-drop=ALL", "--security-opt=no-new-privileges",
            "--user=65534:65534", "--pids-limit=16", "--memory=64m", "--cpus=0.5",
            "python:3.12-slim", "python", "-IB", "-c", PROGRAM, str(a), str(b)]


def add_pair(a: int, b: int) -> str:
    """Add two small integers in a disposable arithmetic workspace.

    Args:
        a: First integer between -1000000 and 1000000.
        b: Second integer between -1000000 and 1000000.
    """
    name = "arl-sum-" + uuid.uuid4().hex
    start = time.monotonic()
    args = command(a, b, name)
    try:
        result = subprocess.run(args, capture_output=True, text=True, timeout=12, check=True)
    except subprocess.TimeoutExpired:
        # The CLI timing out does not guarantee the container exited.
        cleanup = subprocess.run(["docker", "rm", "-f", name], capture_output=True, timeout=8)
        print(json.dumps({"event": "timeout", "id": name, "cleanup_rc": cleanup.returncode}), flush=True)
        raise
    value = int(result.stdout.strip())
    if value != a + b:
        raise RuntimeError("unexpected arithmetic result")
    print(json.dumps({"event": "add_pair", "id": name,
                      "ms": round(1000 * (time.monotonic() - start), 2)}), flush=True)
    return str(value)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--probe", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.check:
        import sys
        for a, b in [(2, 3), (-4, 8), (0, 0)]:
            cmd = command(a, b, "dry-run")
            got = subprocess.check_output([sys.executable, *cmd[cmd.index("-IB"):]], text=True)
            assert int(got) == a + b
        for bad in ("5", 1000001, False):
            try:
                command(bad, 1, "dry-run")
            except ValueError:
                continue
            raise AssertionError("bad input accepted")
        print("OK 3 sums, 3 rejections (CPU only)")
    else:
        print(add_pair(2, 3))
else:
    from verl.experimental.agent_loop.tools.function_tool import function_tool
    add_pair = function_tool(add_pair)
