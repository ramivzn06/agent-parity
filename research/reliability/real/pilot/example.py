"""Exploratory example check added after observing benchmark outcomes."""
import base64
import hashlib
import json
from pathlib import Path
import subprocess as sp
import sys
import uuid

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "autonomous"))
from sandbox.evaluate import command, paths

SCRIPT = """set -eo pipefail
source /opt/miniconda3/bin/activate
conda activate testbed
export PYTHONPATH=/testbed/src
python - <<'CHECK'
import json
import _pytest.pytester as p
assert p.__file__ == '/testbed/src/_pytest/pytester.py'
result = p.RunResult(0, ['=== 1 passed, 1 warning in 0.13s ==='], [], 0.13)
assert result.parseoutcomes()['warnings'] == 1
matched = mismatched = False
try:
    result.assert_warnings(count=1)
    matched = True
except Exception:
    pass
try:
    result.assert_warnings(count=2)
except AssertionError:
    mismatched = True
except Exception:
    pass
print(json.dumps(dict(acceptedOne=matched, rejectedTwo=mismatched)))
CHECK
"""


def check(folder, image):
    report = json.loads((folder/"observation.json").read_text())
    patch = (folder/"candidate.patch").read_bytes()
    paths(patch)
    if hashlib.sha256(patch).hexdigest() != report["patchSha256"]:
        raise ValueError("Unexpected patch")
    name = "example-"+uuid.uuid4().hex
    data = b"\n".join([base64.b64encode(patch), base64.b64encode(SCRIPT.encode()),
                       report["base_commit"].encode(), b""])
    try:
        log = sp.check_output(command(name, image), input=data, timeout=60)
    except sp.TimeoutExpired:
        sp.run(["docker", "rm", "-f", name], timeout=15, check=False)
        raise
    return dict(patchSha256=report["patchSha256"], **json.loads(log.splitlines()[-1]))


if __name__ == "__main__":
    image = json.loads((HERE/"local.json").read_text())["candidate"]["image"]
    rows = []
    for row in json.loads((HERE/"summary.json").read_text()):
        folder = (HERE / row["proof"]).parent
        rows.append(dict(model=row["model"], repeat=row["repeat"], **check(folder, image)))
    print(json.dumps(dict(protocol="post-hoc-public-example-v1", image=image, observations=rows), indent=2))
