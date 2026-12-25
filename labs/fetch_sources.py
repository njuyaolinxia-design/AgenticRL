"""按 labs/frameworks.lock.json 将源码下载到仓库根目录下的 frameworks/。

python3 labs/fetch_sources.py                拉取 verl 恢复对照实验所需的三份源码
python3 labs/fetch_sources.py --all          拉取全部项目和子模块，不下载 LFS 大文件
python3 labs/fetch_sources.py --check        离线核对实验所需的仓库地址与 HEAD
python3 labs/fetch_sources.py --all --check  离线核对所有仓库，不检查未提交的修改
"""

import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


LABS = Path(__file__).resolve().parent
ROOT = LABS.parent
REQUIRED = {"frameworks/verl", "frameworks/uni-agent", "frameworks/uni-agent/verl"}
NAME = r"[A-Za-z0-9_][A-Za-z0-9_.-]*"


def git(directory, *args):
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GIT_LFS_SKIP_SMUDGE="1",
               GIT_ALLOW_PROTOCOL="https", GIT_OPTIONAL_LOCKS="0")
    for name in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR"):
        env.pop(name, None)
    command = ["git", "-c", "filter.lfs.process=", "-c", "filter.lfs.smudge=",
               "-c", "filter.lfs.required=false", "-c", "core.hooksPath=" + os.devnull,
               *args]
    return subprocess.check_output(command, cwd=directory, env=env, text=True).strip()


def entries(repositories, parent="frameworks"):
    for repo in repositories:
        path, url, commit = repo["path"], repo["url"], repo["commit"]
        pattern = re.escape(parent) + "/" + NAME
        if parent != "frameworks":
            pattern += f"(?:/{NAME})*"
        if not re.fullmatch(pattern, path):
            raise ValueError(f"不允许的路径 {path!r}")
        if not re.fullmatch(f"https://github[.]com/{NAME}/{NAME}[.]git", url):
            raise ValueError(f"不允许的远程地址 {url!r}")
        if not re.fullmatch("[0-9a-f]{40}", commit):
            raise ValueError(f"{path} 需要完整的提交 SHA")
        yield path, parent, url, commit
        yield from entries(repo.get("submodules", []), path)


def verify(target, url, commit):
    if not (target / ".git").exists() or git(target, "rev-parse", "HEAD") != commit:
        raise ValueError(f"{target} 已存在且不匹配 {commit}，保留原目录")
    if git(target, "config", "--get", "remote.origin.url") != url:
        raise ValueError(f"{target} 的 origin 与清单不一致，保留原仓库")


def fetch(path, parent, url, commit, *, check):
    target = ROOT / path
    if target.resolve() != target:
        raise ValueError(f"路径含符号链接，拒绝访问 {path}")
    is_child = parent != "frameworks"
    if is_child:
        relative = target.relative_to(ROOT / parent).as_posix()
        link = git(ROOT / parent, "ls-tree", "HEAD", "--", relative)
        if link != f"160000 commit {commit}\t{relative}":
            raise ValueError(f"子模块 {path} 与父仓库记录的提交不一致")

    # 父仓库检出时，Git 会为未初始化的子模块创建空目录。
    placeholder = is_child and target.is_dir() and not any(target.iterdir())
    if target.exists() and not placeholder:
        verify(target, url, commit)
    elif check:
        raise ValueError(f"未找到 {path}，请先去掉 --check 拉取源码")
    else:
        print(f"正在下载 {path}", flush=True)
        target.parent.mkdir(parents=True, exist_ok=True)
        # 只在临时目录内检出，失败时不留下半成品，也不更新已有仓库的索引。
        with tempfile.TemporaryDirectory(dir=target.parent) as folder:
            staging = Path(folder) / "repo"
            staging.mkdir()
            git(staging, "init", "-q")
            git(staging, "remote", "add", "origin", url)
            git(staging, "fetch", "-q", "--depth=1", "--no-tags", "origin", commit)
            git(staging, "checkout", "-q", "--detach", commit)
            verify(staging, url, commit)
            staging.rename(target)
    print(f"已核对 {path}  {commit[:12]}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--all", action="store_true", help="包括全部仓库和子模块")
    parser.add_argument("--check", action="store_true", help="只核对版本，不联网或写入")
    args = parser.parse_args()
    lock = json.loads((LABS / "frameworks.lock.json").read_text(encoding="utf-8"))
    repos = list(entries(lock["repositories"]))
    if not REQUIRED.issubset({item[0] for item in repos}):
        raise ValueError("版本清单缺少 verl 对照实验所需的仓库")
    for item in repos:
        if args.all or item[0] in REQUIRED:
            fetch(*item, check=args.check)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, TypeError, KeyError, subprocess.CalledProcessError) as exc:
        sys.exit(f"源码检查或下载失败，原因是 {exc}")
