"""Build a deterministic kit from the exact scripts served on the site."""
from pathlib import Path
from subprocess import run, DEVNULL
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

labs = Path(__file__).resolve().parent / 'static/labs'
files = ['PAIRS.md', 'verl_project.py', 'arith_tool.py', 'prepare_pairs.py', 'run_pairs.sh']
def bundle(name, folder, sources):
    with ZipFile(labs / name, 'w') as kit:
        for filename in sources:
            info = ZipInfo(folder + '/' + ('README.md' if filename.endswith('.md') else Path(filename).name))
            info.external_attr = 0o100644 << 16
            kit.writestr(info, (labs / filename).read_bytes(), compress_type=ZIP_DEFLATED)


bundle('verl-pairs.zip', 'pairs', files)
bundle('boat.zip', 'boat', ['boat/README.md', 'boat/boat.py', 'boat/practice.py', 'boat/assemble.py'])

# Keep the phone exercise in sync with the downloadable six-step CPU lab.
# The sample contains only the deterministic teaching events.
with TemporaryDirectory() as directory:
    run([sys.executable, str(labs / 'verl_project.py'), '--out', str(Path(directory) / 'pairs')],
        check=True, stdout=DEVNULL)
    (labs / 'pairs-events.jsonl').write_bytes((Path(directory) / 'pairs/events.jsonl').read_bytes())

bundle('incident-lab.zip', 'incident', ['INCIDENT.md', 'pairs-events.jsonl', 'rescore.py', 'punctuation.py'])
