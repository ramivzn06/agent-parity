"""Opt-in local SWE-bench Lite grading. No downloads or host-side patch application."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import uuid

SHA = "438e281d80587aa7be470896ce410557002fde02d2ceee3e099331d308f62dd3"
CATALOG = Path(__file__).resolve().parents[1] / "catalog/tickets.json"
LIMIT = 256 * 1024


def paths(patch):
    """Accept only regular git text changes to existing non-test files."""
    if len(patch) > LIMIT or b"\0" in patch or b"\r" in patch:
        raise ValueError("Invalid patch size or encoding")
    blocks = patch.decode().split("diff --git ")
    if blocks[0] or not 1 <= len(blocks) - 1 <= 32:
        raise ValueError("Expected 1–32 git diffs")
    files = []
    for block in blocks[1:]:
        lines = block.splitlines()
        match = re.fullmatch(r"a/([a-zA-Z0-9_./-]+) b/\1", lines[0]) if lines else None
        if not match:
            raise ValueError("Invalid git path")
        name = match[1]
        if name in files or any(
            not part or part.startswith((".", "-")) or
            re.fullmatch(r"tests?|test_.*|.*_test\.py|conftest\.py", part.lower())
            for part in name.split("/")
        ):
            raise ValueError("Duplicate or excluded path")
        if len(lines) > 1 and re.fullmatch(r"index [0-9a-f]+\.\.[0-9a-f]+( 100(644|755))?", lines[1]):
            del lines[1]
        if lines[1:3] != ["--- a/" + name, "+++ b/" + name] or len(lines) < 5:
            raise ValueError("File changes must have matching headers")
        if not lines[3].startswith("@@ ") or any(
            not line.startswith((" ", "+", "-", "@@ ", "\\ No newline")) or
            line.startswith(("--- ", "+++ ")) for line in lines[3:]
        ):
            raise ValueError("Only ordinary text hunks are supported")
        files.append(name)
    return files


def instance(source, key):
    import pyarrow.parquet as pq
    from swebench.harness.utils import make_test_spec
    if hashlib.sha256(source.read_bytes()).hexdigest() != SHA:
        raise ValueError("Unexpected dataset checksum")
    ticket = next((t for t in json.loads(CATALOG.read_text()) if t["instance_id"] == key), None)
    if not ticket or key == "sympy__sympy-13177":
        raise ValueError("Unknown ticket or inconsistent test definitions")
    row, = pq.read_table(source, filters=[("instance_id", "=", key)], columns=[
        "instance_id", "repo", "base_commit", "image", "version", "FAIL_TO_PASS",
        "PASS_TO_PASS", "log_parser", "eval_type", "eval_script"]).to_pylist()
    spec = make_test_spec(row)
    if (row["repo"] != ticket["repo"] or row["base_commit"] != ticket["base_commit"]
            or len(spec.FAIL_TO_PASS) != ticket["fail_to_pass"]
            or len(spec.PASS_TO_PASS) != ticket["pass_to_pass"]):
        raise ValueError("Catalog mismatch")
    return spec, ticket


def command(name, image, baseline=False):
    apply = '' if baseline else 'echo "$patch" | base64 -d | git apply --index - || exit 42; '

    return ["docker", "run", "--pull=never", "--rm", "-i", "--name", name,
            "--network=none", "--cap-drop=ALL", "--security-opt=no-new-privileges",
            "--pids-limit=256", "--cpus=2", "--memory=4g", "--memory-swap=4g",
            "--ulimit", "fsize=67108864:67108864", "--log-driver=none",
            "--workdir=/testbed", "--entrypoint=/bin/bash", image, "-c",
            'set -eo pipefail; read -r patch; read -r script; read -r commit; '
            'if [ "$(git rev-parse HEAD)" != "$commit" ]; then '
            'test "$(git log -1 --format=%s)" = SWE-bench; '
            'test "$(git log -1 --format=%P)" = "$commit"; '
            'git checkout --detach "$commit"; fi; '
            'test "$(git rev-parse HEAD)" = "$commit"; '
            'test "$(git write-tree)" = "$(git rev-parse "$commit^{tree}")"; '
            'git diff --quiet; ' + apply +
            'echo "$script" | base64 -d > /tmp/arena-eval.sh; '
            'exec /bin/bash /tmp/arena-eval.sh 2>&1 | head -c 16777216']


def verdict(report, ticket):
    if not report.get("tests_status") or report.get("infra_failure"):
        raise RuntimeError("No gradeable test output")
    failed = not report["resolved"]
    for key in ("FAIL_TO_PASS", "PASS_TO_PASS"):
        suite = report["tests_status"][key]
        if len(suite["success"]) + len(suite["failure"]) != ticket[key.lower()]:
            raise RuntimeError("Incomplete test counts")
        failed = failed or bool(suite["failure"])
    return "failed" if failed else "passed"


def grade(spec, ticket, patch, agent, *, baseline=False):
    if baseline:
        if patch:
            raise ValueError("A baseline must not include a patch")
    else:
        paths(patch)
    from swebench.harness.grading import get_eval_report
    name = "parity-" + uuid.uuid4().hex
    image = subprocess.check_output(
        ["docker", "image", "inspect", "--format={{.Id}}", spec.image],
        timeout=15, text=True).strip()
    if not re.fullmatch("sha256:[0-9a-f]{64}", image):
        raise ValueError("Expected local image ID")
    data = b"\n".join([base64.b64encode(patch), base64.b64encode(spec.eval_script.encode()),
                       ticket["base_commit"].encode(), b""])
    start = time.monotonic()
    try:
        run = subprocess.run(command(name, image, baseline), input=data, stdout=subprocess.PIPE, timeout=600)
    except subprocess.TimeoutExpired:
        subprocess.run(["docker", "rm", "-f", name], timeout=15, check=False)
        raise
    if run.returncode == 42:
        raise ValueError("Patch could not be applied or test process exited 42")
    if run.returncode in (125, 126, 127, 137) or len(run.stdout) >= 16777216:
        raise RuntimeError("Incomplete Docker execution")
    prediction = dict(instance_id=spec.instance_id, model_name_or_path=agent, model_patch=patch.decode())
    with tempfile.TemporaryDirectory() as temp:
        log = Path(temp) / "output.txt"
        log.write_text(run.stdout.decode(errors="replace"))
        report = get_eval_report(spec, prediction, str(log), True)[spec.instance_id]
    status = verdict(report, ticket)
    offline = b"Temporary failure in name resolution" in run.stdout or b"Network is unreachable" in run.stdout
    return dict(status="ungraded" if offline else status, networkBlocked=offline,
                logSha256=hashlib.sha256(run.stdout).hexdigest(),

                tests=report["tests_status"], image=image, base_commit=ticket["base_commit"],
                evaluationMs=round((time.monotonic() - start) * 1000))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("instance_id")
    parser.add_argument("patch", type=Path)
    parser.add_argument("--dataset", required=True, type=Path)
    parser.add_argument("--agent", required=True)
    args = parser.parse_args()
    result = dict(agent=args.agent, instance_id=args.instance_id, costUsd=None, autonomy=None)
    try:
        with args.patch.open("rb") as stream:
            patch = stream.read(LIMIT + 1)
        result.update(files=paths(patch), patchSha256=hashlib.sha256(patch).hexdigest())
        spec, ticket = instance(args.dataset, args.instance_id)
        result.update(grade(spec, ticket, patch, args.agent))
    except Exception as exc:
        result.update(status="ungraded", error=str(exc))
    print(json.dumps(result))
    return {"passed": 0, "failed": 1, "ungraded": 2}[result["status"]]


if __name__ == "__main__":
    sys.exit(main())
