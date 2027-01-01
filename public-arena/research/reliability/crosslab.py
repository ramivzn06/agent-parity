"""Offline export and local, Docker-isolated scoring. No provider SDK or remote API."""
from pathlib import Path
import argparse
import json
import hashlib
import re
import subprocess
from run import groups, root

LABS = ("openai", "anthropic", "google", "xai")


def export():
    for batch,prompt in enumerate(groups(),1):
        for repeat in range(1,4):
            yield dict(batch=batch,repeat=repeat,prompt=prompt,
                       promptHash=hashlib.sha256(prompt.encode()).hexdigest())


def parse(records):
    requests={(r["batch"],r["repeat"]):r for r in export()}
    result={}
    lab=model=None
    for line in records:
        if len(line)>200000:
            raise ValueError("Oversized record")
        r=json.loads(line)
        key=(r["batch"],r["repeat"])
        if any(type(n) is not int for n in key) or key not in requests or key in result:
            raise ValueError("Invalid or duplicate batch")
        if r["provider"] not in LABS or not re.fullmatch(r"[a-zA-Z0-9._-]{1,120}",r["model"]):
            raise ValueError("Unsupported identity")
        if lab and (lab,model)!=(r["provider"],r["model"]):
            raise ValueError("One provider and model per file")
        lab,model=r["provider"],r["model"]
        if r["promptHash"]!=requests[key]["promptHash"] or not isinstance(r["answer"],str):
            raise ValueError("Protocol mismatch")
        result[key]=r
    if len(result)!=30:
        raise ValueError("All 30 records required")
    return result


def score(records):
    # Reuse the exact frozen JS scorer in an isolated copy with a single
    # externally labelled model. Never replace or merge official observations.
    import tempfile
    import shutil
    with tempfile.TemporaryDirectory() as d:
        home=Path(d)/"study"
        for folder in (home/"suite",home/"runs",home/"reports",home.parent/"native"):
            folder.mkdir(parents=True)
        for file in ("worker.cjs","suite/tasks.json"):
            shutil.copyfile(root/file,home/file)
        (home.parent/"native/protocol.json").write_text(json.dumps({"models":["external"]}))
        shutil.copyfile(root/"grade.mjs",home/"grade.mjs")
        for (batch,repeat),r in records.items():
            (home/"runs"/f"external-{repeat}-{batch}.json").write_text(json.dumps({
                **r,"model":"external","status":"completed"}))
        subprocess.run(["node","grade.mjs","--external"],cwd=home,check=True,stdout=subprocess.DEVNULL)
        first=next(iter(records.values()))
        for row in json.loads((home/"results.json").read_text()):
            row.update(model=first["model"],provider=first["provider"],provenance="external-unverified")
            row.pop("proof")
            yield row


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("--score",type=Path)
    args=cli.parse_args()
    if args.score:
        with args.score.open() as stream:
            print(json.dumps(list(score(parse(stream))),indent=2))
    else:
        for record in export():
            print(json.dumps(record))
