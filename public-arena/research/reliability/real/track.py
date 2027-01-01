"""Public metadata only. Never pass the source parquet to an agent."""
import argparse
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "autonomous"))
from sandbox.evaluate import LIMIT, grade, paths
from fleet.batch import compare

SHA = "d4f5a245c75319fa8240c540674958c4d491e82edf274b144d43836bdcbc4567"
CATALOG = HERE / "tickets.json"
PACKAGES = {"pytest": "src/_pytest", "flask": "src/flask",
            "scikit-learn": "sklearn", "matplotlib": "lib/matplotlib"}


def metadata(row):
    try:
        changed = paths(row["patch"].encode())
    except ValueError:
        return None
    package = row["repo"].split("/")[1]
    prefix = PACKAGES.get(package, package) + "/"
    if (len(changed) < 2 or not row["FAIL_TO_PASS"] or not row["PASS_TO_PASS"]
            or not all(p.startswith(prefix) and p.endswith(".py") for p in changed)):
        return None
    size = sum(line.startswith(("+", "-")) and not line.startswith(("+++ ", "--- "))
               for line in row["patch"].splitlines())
    key = row["instance_id"]
    return dict(instance_id=key, repo=row["repo"], base_commit=row["base_commit"],
                pr_url="https://github.com/" + row["repo"] + "/pull/" + key.rsplit("-", 1)[1],
                production_files=len(changed), changed_lines=size,
                fail_to_pass=len(row["FAIL_TO_PASS"]), pass_to_pass=len(row["PASS_TO_PASS"]))


def complexity(t):
    return t["changed_lines"] + 20 * (t["production_files"] - 2), t["instance_id"]


def select(rows):
    eligible = sorted(filter(None, map(metadata, rows)), key=complexity)
    selected = []
    for i in range(5):
        bucket = eligible[i*len(eligible)//5:(i+1)*len(eligible)//5]
        groups = defaultdict(list)
        for t in bucket:
            groups[t["repo"]].append(t)
        order = sorted((j, k, row) for k, group in groups.items()
                       for j, row in enumerate(sorted(group, key=lambda x: sha256(x["instance_id"].encode()).hexdigest())))
        selected.extend(dict(t, level=i+1) for _, _, t in order[:20])
    if len(set(t["instance_id"] for t in selected)) != 100:
        raise ValueError("Invalid sample")
    return sorted(selected, key=complexity)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--write", action="store_true")
    actions.add_argument("--prompt", metavar="ID")
    actions.add_argument("--evaluate", metavar="ID")
    parser.add_argument("--patch", type=Path)
    parser.add_argument("--agent")
    args = parser.parse_args()
    import pyarrow.parquet as pq
    from swebench.harness.utils import make_test_spec
    if sha256(args.dataset.read_bytes()).hexdigest() != SHA:
        raise ValueError("Wrong SWE-bench revision")
    rows = pq.read_table(args.dataset).to_pylist()
    chosen = select(rows)
    lookup = {row["instance_id"]: row for row in rows}
    for t in chosen:
        spec = make_test_spec(lookup[t["instance_id"]].copy())
        if len(spec.FAIL_TO_PASS) != t["fail_to_pass"] or len(spec.PASS_TO_PASS) != t["pass_to_pass"]:
            raise ValueError("Incompatible test definitions")
    if args.write:
        CATALOG.write_text(json.dumps(chosen, indent=2, sort_keys=True) + "\n")
    elif json.loads(CATALOG.read_text()) != chosen:
        raise ValueError("Unexpected catalog")
    key = args.prompt or args.evaluate
    if not key:
        print("Verified 100 test specifications across", len({t["repo"] for t in chosen}), "repos.")
        return 0
    ticket = next((t for t in chosen if t["instance_id"] == key), None)
    if not ticket:
        parser.error("Use an ID in tickets.json")
    row = lookup[key]
    if args.prompt:
        print(json.dumps({k: row[k] for k in ("instance_id", "repo", "base_commit", "problem_statement")}))
        return 0
    if not args.patch or not args.agent:
        parser.error("Include --patch and --agent")
    with args.patch.open("rb") as stream:
        patch = stream.read(LIMIT+1)
    paths(patch)
    spec = make_test_spec(row.copy())
    baseline = grade(spec, ticket, b"", args.agent, baseline=True)
    candidate = grade(spec, ticket, patch, args.agent)
    result = compare(key, args.agent, patch, candidate, baseline)
    result["datasetSha256"] = SHA
    print(json.dumps(result))
    return {"passed": 0, "failed": 1, "ungraded": 2}[result["status"]]


if __name__ == "__main__":
    raise SystemExit(main())
