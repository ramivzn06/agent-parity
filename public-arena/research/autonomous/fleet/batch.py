"""One disposable local container at a time. Run as python -m fleet.batch."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import time
from sandbox.evaluate import LIMIT, SHA, grade, instance, paths


def compare(key, agent, patch, candidate, baseline):
    result = dict(instance_id=key, agent=agent, datasetSha256=SHA,
                  patchSha256=hashlib.sha256(patch).hexdigest(),
                  baseline=baseline, candidate=candidate, status="ungraded")
    if (candidate["image"] != baseline["image"] or candidate["base_commit"] != baseline["base_commit"]
            or "ungraded" in (baseline["status"], candidate["status"])):
        return result
    for suite in ("FAIL_TO_PASS", "PASS_TO_PASS"):
        old, new = baseline["tests"][suite], candidate["tests"][suite]
        if set(old["success"] + old["failure"]) != set(new["success"] + new["failure"]):
            return result
    if (baseline["tests"]["PASS_TO_PASS"]["failure"]
            or not baseline["tests"]["PASS_TO_PASS"]["success"]
            or not baseline["tests"]["FAIL_TO_PASS"]["failure"]):
        return result
    result["status"] = candidate["status"]
    return result


def jobs(folder, limit):
    catalog = Path(__file__).resolve().parents[1] / "catalog/tickets.json"
    valid = {row["instance_id"] for row in json.loads(catalog.read_text())}
    valid.discard("sympy__sympy-13177")
    selected = []
    for path in sorted(folder.glob("*/*.patch")):
        agent, key = path.parent.name, path.stem
        if key not in valid or not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", agent):
            raise ValueError("Invalid agent or incompatible ticket")
        if path.is_symlink() or path.parent.is_symlink() or not path.is_file():
            raise ValueError("Expected regular patch file")
        selected.append((key, agent, path))
        if len(selected) >= limit:
            break
    if not selected:
        raise ValueError("Expected INPUT/AGENT/INSTANCE.patch")
    return selected


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--limit", type=int, default=1)
    parser.add_argument("--minutes", type=int, default=30)
    args = parser.parse_args()
    if not (1 <= args.limit <= 299 and 1 <= args.minutes <= 1440):
        parser.error("Use 1–299 pairs and a 1–1440 minute launch window")
    deadline = time.monotonic() + args.minutes * 60
    selected = jobs(args.input, args.limit)
    exit_code = 0
    with args.output.open("x", encoding="utf-8") as output:
        for key, agent, path in selected:
            try:
                with path.open("rb") as stream:
                    patch = stream.read(LIMIT+1)
                paths(patch)
                spec, ticket = instance(args.dataset, key)
                if time.monotonic() >= deadline:
                    return 2
                baseline = grade(spec, ticket, b"", agent, baseline=True)
                if time.monotonic() >= deadline:
                    return 2
                candidate = grade(spec, ticket, patch, agent)
                result = compare(key, agent, patch, candidate, baseline)
            except Exception as error:
                result = dict(instance_id=key, agent=agent, status="ungraded",
                              reason=type(error).__name__)
            print(json.dumps(result), file=output, flush=True)
            exit_code = max(exit_code, {"passed": 0, "failed": 1, "ungraded": 2}[result["status"]])
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
