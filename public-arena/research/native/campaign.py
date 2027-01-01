"""Run one prepaid ChatGPT-only protocol. No API credentials, purchases or retries."""
import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import time

root = Path(__file__).resolve().parent
protocol = json.loads((root/"protocol.json").read_text())


def guard(account, limits):
    if account.get("type") != "chatgpt" or limits.get("planType") != "pro":
        raise RuntimeError("Not a Pro subscription")
    credit = limits.get("credits") or {}
    if credit.get("hasCredits") is not False or credit.get("balance") != "0":
        raise RuntimeError("Cannot exclude credits")
    if limits.get("rateLimitReachedType") or limits.get("primary", {}).get("usedPercent", 100) >= 80:
        raise RuntimeError("Quota guard")


def invoke(model, prompt, report, destination, cwd):
    env = {k:os.environ[k] for k in ("PATH","HOME","TMPDIR","LANG") if k in os.environ}
    proc = subprocess.Popen(["codex","app-server"], cwd=cwd, env=env, text=True,
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)

    def recv():
        data = json.loads(proc.stdout.readline())
        if "id" in data and "method" in data:
            raise RuntimeError("Unexpected server request")
        return data

    def rpc(method, params):
        print(json.dumps(dict(id=1,method=method,params=params)),file=proc.stdin,flush=True)
        while True:
            msg=recv()
            if "id" in msg:
                if "error" in msg:
                    raise RuntimeError(method+" error "+str(msg["error"]["code"]))
                return msg["result"]

    try:
        rpc("initialize",dict(clientInfo=dict(name="parity",version="1.0")))
        guard(rpc("account/read",{})["account"],rpc("account/rateLimits/read",{})["rateLimits"])
        thread = rpc("thread/start",dict(model=model,modelProvider="openai",ephemeral=True,
            cwd=cwd, approvalPolicy="never",sandbox="read-only",
            config={"model_reasoning_effort":"medium","features.shell_tool":False,
                    "web_search":"disabled","project_doc_max_bytes":0},
            baseInstructions="Solve the provided programming ticket from its source. Use no tools. Output only the requested text."))
        if thread["model"]!=model or thread["modelProvider"]!="openai":
            raise RuntimeError("Model mismatch")
        if not destination:
            return
        report.update(status="unavailable",tokens=None,modelReported=thread["model"])
        destination.write_text(json.dumps(report)+"\n")
        start=time.monotonic()
        rpc("turn/start",dict(threadId=thread["thread"]["id"],effort="medium",model=model,
                              input=[{"type":"text","text":prompt}]))
        answer=""
        while True:
            msg=recv()
            kind=msg.get("method")
            data=msg.get("params",{})
            if kind=="thread/tokenUsage/updated":
                report["tokens"]=data["tokenUsage"]["last"]["totalTokens"]
            if kind=="item/completed":
                item=data["item"]
                if item["type"]=="agentMessage":
                    answer=item["text"].strip()
                elif item["type"] not in ("reasoning","userMessage"):
                    raise RuntimeError("Unexpected item: "+item["type"])
            if kind=="turn/completed":
                if data["turn"]["status"]!="completed" or not answer:
                    raise RuntimeError("No complete response")
                report.update(status="completed",answer=answer,durationMs=round((time.monotonic()-start)*1000))
                destination.write_text(json.dumps(report,indent=2)+"\n")
                return
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()


def main():
    if protocol["maxExtraSpendEUR"]!=0 or protocol["maxTurns"]!=18:
        raise RuntimeError("Unexpected budget")
    for line in (root/"inputs.sha256").read_text().splitlines():
        digest,name=line.split()
        if hashlib.sha256((root/name).read_bytes()).hexdigest()!=digest:
            raise RuntimeError("Inputs changed")
    if subprocess.check_output(["codex","--version"],text=True).strip().split()[-1]!=protocol["cli"]:
        raise RuntimeError("Check CLI version")
    models=protocol["models"]
    for repeat in range(3):
        for ticket in protocol["tickets"][::1 if repeat%2==0 else -1]:
            for model in models[repeat:]+models[:repeat]:
                dest=root/"reports"/f"{model}-{ticket}-{repeat+1}.json"
                if dest.exists():
                    continue
                report=dict(model=model,ticket=ticket,repeat=repeat+1)
                print(dest.name,flush=True)
                with tempfile.TemporaryDirectory() as cwd:
                    signal.alarm(120)
                    try:
                        invoke(model,(root/(ticket+".txt")).read_text(),report,dest,cwd)
                    except RuntimeError as err:
                        print(err,flush=True)
                        if not dest.exists():
                            raise
                    finally:
                        signal.alarm(0)


if __name__=="__main__":
    signal.signal(signal.SIGALRM,lambda *_: (_ for _ in ()).throw(TimeoutError()))
    main()
