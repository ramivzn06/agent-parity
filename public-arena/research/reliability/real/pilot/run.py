"""One included-quota Codex session on the public pytest snapshot, on macOS."""
import hashlib
import json
import os
from pathlib import Path
import subprocess as sp
import sys
import tempfile
import time

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "native"))
from campaign import guard

BASE = "6d6bc97231f2d9a68002f1d191828fd3476ca8b8"
TREE = "4f3dc88785c36e711707f381317272ddc81f3725"
MODEL = "gpt-6.3-astra"
INSTRUCTION = """Fix the public ticket below in this pytest checkout. Inspect the source and implement the complete production fix yourself, including related components where necessary. Change existing production Python files under src/ only. Do not edit tests or documentation. No network, external paths, history, installation, or subagents. Check your changes locally with available tools. Stop when done. Briefly summarize.\n\n"""


def check(directory, env):
    proc = sp.Popen(["codex", "app-server"], cwd=directory, env=env, text=True,
                    stdin=sp.PIPE, stdout=sp.PIPE, stderr=sp.DEVNULL)
    try:
        def rpc(method, params):
            print(json.dumps(dict(id=1, method=method, params=params)), file=proc.stdin, flush=True)
            for line in proc.stdout:
                msg = json.loads(line)
                if "id" in msg:
                    return msg["result"]
            raise RuntimeError("Account status unavailable")
        rpc("initialize", dict(clientInfo=dict(name="parity", version="1.0")))
        guard(rpc("account/read", {})["account"], rpc("account/rateLimits/read", {})["rateLimits"])
    finally:
        proc.terminate()
        proc.wait(timeout=10)


def main():
    global MODEL
    if len(sys.argv) > 3:
        if sys.argv[3] not in ("gpt-6.3-astra", "gpt-6.2-astra", "gpt-6.2-sol"):
            raise ValueError("Unknown model")
        MODEL = sys.argv[3]
    prompt = Path(sys.argv[1]).read_bytes()
    if hashlib.sha256(prompt).hexdigest() != "5bc689a8b3cf8430b8f16b2dcfc3b07cc64c506d356095dc057ba3de07decdca":
        raise RuntimeError("Use the pinned prompt export")
    output = Path(sys.argv[2]).resolve()
    output.mkdir()
    env = {k: os.environ[k] for k in ("PATH", "HOME", "LANG") if k in os.environ}
    version = sp.check_output(["codex", "--version"], env=env, text=True).strip()
    if version != "codex-cli 0.180.0-alpha.5.1" or sys.platform != "darwin":
        raise RuntimeError("Revalidate sandbox for other platforms or versions")
    with tempfile.TemporaryDirectory(dir="/private/tmp") as tmp:
        tmp = Path(tmp)
        repo = tmp/"fetch"
        work = tmp/"work"
        work.mkdir()
        def git(root, *args):
            return sp.check_output(["git", "-C", str(root), *args], env=env, stderr=sp.DEVNULL)
        repo.mkdir()
        git(repo, "init", "-q")
        git(repo, "fetch", "--depth=1", "https://github.com/pytest-dev/pytest", BASE)
        if git(repo, "rev-parse", BASE+"^{tree}").decode().strip() != TREE:
            raise RuntimeError("Unexpected tree")
        sp.run(["tar", "-xf", "-"], cwd=work, input=git(repo, "archive", BASE), check=True)
        git(work, "init", "-q")
        git(work, "add", "-f", ".")
        profile = 'permissions.pilot.filesystem={":minimal"="read","/usr"="read","/bin"="read","/opt/homebrew"="read","/System"="read","'+str(work)+'"="write","/Users"="deny","/private/tmp"="deny"}'
        sentinel = tmp/"marker"
        sentinel.write_text("test")
        probe = 'if cat "$1" >/dev/null 2>&1 || cat "$2" >/dev/null 2>&1; then exit 1; fi; test -r README.rst && touch .check && rm .check'
        sp.run(["codex", "sandbox", "-P", "pilot", "-c", profile, "--", "/bin/sh", "-c",
                probe, "_", str(sentinel), str(HERE/"run.py")], cwd=work, env=env, check=True)
        check(tmp, env)
        cmd = ["codex", "exec", "--ephemeral", "--ignore-user-config", "--ignore-rules",
               "-c", 'default_permissions="pilot"', "-c", profile, "-c", 'approval_policy="never"',
               "-c", 'model_provider="openai"', "-c", 'model_reasoning_effort="medium"',
               "-c", 'web_search="disabled"', "-c", "project_doc_max_bytes=0",
               "-c", 'shell_environment_policy.inherit="none"', "--disable", "multi_agent",
               "-m", MODEL, "--json", "-"]
        start = time.monotonic()
        result = sp.run(cmd, input=INSTRUCTION+json.loads(prompt)["problem_statement"], cwd=work,
                        env=env, capture_output=True, timeout=270, text=True)
        if result.returncode:
            print(result.stderr[:320], file=sys.stderr)
            raise RuntimeError("Agent unavailable")
        events = [json.loads(line) for line in result.stdout.splitlines()]
        end = next(row for row in events if row["type"]=="turn.completed")
        patch = git(work, "diff", "--no-ext-diff")
        actions = [row["item"]["type"] for row in events if row["type"] == "item.completed"]
        record = dict(modelRequested=MODEL, base_commit=BASE, tree=TREE, agent=version,
                      durationMs=round((time.monotonic()-start)*1000), actions=actions,
                      usage=end["usage"], patchSha256=hashlib.sha256(patch).hexdigest())
        (output/"candidate.patch").write_bytes(patch)
        (output/"observation.json").write_text(json.dumps(record, indent=2)+"\n")
        print(record)


if __name__ == "__main__":
    main()
