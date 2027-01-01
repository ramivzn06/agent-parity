"""Diagnostic rerun with the image's existing dependencies and explicit source imports."""
import hashlib
import json
from pathlib import Path
import sys
import pyarrow.parquet as pq
from swebench.harness.utils import make_test_spec

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import track

KEY = "pytest-dev__pytest-8952"
LOADER = """export PYTHONPATH=/testbed/src
python -c 'import _pytest.pytester as p; assert p.__file__ == "/testbed/src/_pytest/pytester.py"' || exit 42"""


def main():
    dataset = Path(sys.argv[1])
    if hashlib.sha256(dataset.read_bytes()).hexdigest() != track.SHA:
        raise ValueError("Expected pinned full dataset")
    ticket = next(t for t in json.loads(track.CATALOG.read_text()) if t["instance_id"] == KEY)
    row, = pq.read_table(dataset, filters=[("instance_id", "=", KEY)]).to_pylist()
    if row["eval_script"].count("python -m pip install -e .") != 1:
        raise ValueError("Unexpected install step")
    row["eval_script"] = row["eval_script"].replace("python -m pip install -e .", LOADER)
    spec = make_test_spec(row)
    run = Path(sys.argv[2]) if len(sys.argv)>2 else HERE
    patch = (run / "candidate.patch").read_bytes()
    model = json.loads((run / "observation.json").read_text())["modelRequested"]
    baseline = track.grade(spec, ticket, b"", model, baseline=True)
    candidate = track.grade(spec, ticket, patch, model)
    result = track.compare(KEY, model, patch, candidate, baseline)
    result.update(datasetSha256=track.SHA, protocol="offline-local-source-v1")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
