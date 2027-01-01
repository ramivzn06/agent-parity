"""90 subscription turns at most. Run only on a fresh copy. No external API key."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import signal
import sys
import tempfile
import subprocess
import os

root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent/"native"))
from campaign import invoke, protocol

instruction="""Fix ten independent JavaScript tickets. For each, the two files a.js and b.js each export a single synchronous function expression. The caller evaluates b(a(input)). Respect the interface and the contract of each file. Replace BOTH functions for each ticket. No imports, tools, global state, dynamic code or IO. Node 22. Return only a valid JSON array of 10 objects with keys "id", "a", "b". Values are strings. Use concise JS arrow functions, no exports, no markdown. Preserve order and exact IDs.
"""


def groups():
    tasks=json.loads((root/"suite/tasks.json").read_text())
    assert len(tasks)==100 and len({t["id"] for t in tasks})==100
    families={}
    for task in tasks:
        families.setdefault(task["id"].rsplit("-",1)[0],[]).append(task)
    assert len(families)==10 and all(len(f)==10 for f in families.values())
    for i in range(10):
        batch=[sorted(f,key=lambda x:x["id"])[(i+j)%10] for j,f in enumerate(families.values())]
        prompt=instruction+json.dumps([{k:t[k] for k in ("id","title","issue","a","b")} for t in batch],ensure_ascii=False)
        yield prompt


def job(item):
    model,repeat,batch,prompt=item
    dest=root/"runs"/f"{model}-{repeat}-{batch}.json"
    try:
        dest.touch(exist_ok=False)
    except FileExistsError:
        return
    report=dict(model=model,repeat=repeat,batch=batch,promptHash=hashlib.sha256(prompt.encode()).hexdigest())
    with tempfile.TemporaryDirectory() as cwd:
        signal.alarm(210)
        try:
            invoke(model,prompt,report,dest,cwd)
        except Exception as exc:
            if not dest.stat().st_size:
                dest.unlink()
                raise
            print(type(exc).__name__,flush=True)
        finally:
            signal.alarm(0)
    print(dest.name,report["status"],report.get("durationMs"),flush=True)


if __name__=="__main__":
    if subprocess.check_output(["codex","--version"],text=True).strip().split()[-1]!=protocol["cli"]:
        raise RuntimeError("Unexpected CLI")
    prompts=list(groups())
    models=["gpt-6.3-astra","gpt-6.2-astra","gpt-6.2-sol"]
    (root/"runs").mkdir(exist_ok=True)
    schedule=[(m,r+1,i+1,prompts[i]) for r in range(3) for i in (range(10) if r!=1 else reversed(range(10))) for m in models[r:]+models[:r]]
    signal.signal(signal.SIGALRM,lambda *_: (_ for _ in ()).throw(TimeoutError()))
    with concurrent.futures.ProcessPoolExecutor(max_workers=4) as pool:
        for _ in pool.map(job,schedule):
            pass
