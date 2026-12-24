"""Build a deterministic kit from the exact scripts served on the site."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

labs = Path(__file__).resolve().parent / 'static/labs'
files = ['PAIRS.md', 'verl_project.py', 'arith_tool.py', 'prepare_pairs.py', 'run_pairs.sh']
with ZipFile(labs / 'verl-pairs.zip', 'w') as kit:
    for filename in files:
        info = ZipInfo('pairs/' + ('README.md' if filename == 'PAIRS.md' else filename))
        info.external_attr = 0o100644 << 16
        kit.writestr(info, (labs / filename).read_bytes(), compress_type=ZIP_DEFLATED)
