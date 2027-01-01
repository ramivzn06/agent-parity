"""Offline baseline and candidate evaluation on a trusted local Docker daemon."""
import argparse
import io
import json
import os
from pathlib import Path
import re
import subprocess as sp
import tarfile
import tempfile
import uuid

LIMIT = 32 * 1024 * 1024


def require(condition):
    if not condition:
        raise ValueError("Unsupported input")


def snapshots(repo, patch, allowed):
    require(0 < len(patch) <= 1024 * 1024)
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
               GIT_ALLOW_PROTOCOL="", GIT_NO_LAZY_FETCH="1", GIT_OPTIONAL_LOCKS="0")

    def git(*args, data=b""):
        return sp.check_output(["git", "-c", "core.hooksPath=/dev/null", "-c",
                                "core.fsmonitor=false", *args], input=data, stderr=sp.DEVNULL,
                               cwd=repo, env=env, timeout=30)

    head = git("rev-parse", "--verify", "HEAD").decode().strip()
    require(not git("status", "--porcelain", "--untracked-files=no", "--ignore-submodules=all"))
    require(git("rev-parse", "--show-object-format").strip() == b"sha1")
    objects = Path(repo, git("rev-parse", "--git-path", "objects").decode().strip()).resolve()
    require(os.pathsep not in str(objects))
    with tempfile.TemporaryDirectory() as temp:
        repo = Path(temp)
        git("init", "--quiet", "--bare", "--template=")
        env["GIT_ALTERNATE_OBJECT_DIRECTORIES"] = str(objects)
        git("read-tree", head)
        git("apply", "--cached", "--whitespace=nowarn", "-", data=patch)
        tree = git("write-tree").decode().strip()
        names = git("diff-tree", "--no-renames", "--name-only", "-r", "-z", head, tree)
        changed = set(names.decode().split("\0")) - {""}
        require(changed and changed.issubset(allowed))

        def archive(ref):
            entries = git("ls-tree", "-rlz", ref).split(b"\0")
            total = 0
            require(len(entries) <= 20001)
            for entry in filter(None, entries):
                mode, _, _, size = entry.split(b"\t", 1)[0].split()
                require(mode in (b"100644", b"100755"))
                total += int(size)
            require(total <= LIMIT)
            data = git("archive", "--format=tar", ref)
            with tarfile.open(fileobj=io.BytesIO(data), mode="r:") as tar:
                seen = set()
                for member in tar:
                    require(member.isfile() or member.isdir())
                    require(not member.name.startswith("/") and ".." not in member.name.split("/"))
                    if member.isfile():
                        seen.add(member.name)
                require(changed.issubset(seen))
            return data

        return archive(head), archive(tree), len(changed)


def image_id(image):
    require(not image.startswith("-"))
    host = os.getenv("DOCKER_HOST")
    require(not host or host.startswith("unix:///"))
    endpoint = sp.check_output(["docker", "context", "inspect", "--format",
                                "{{.Endpoints.docker.Host}}"], stderr=sp.DEVNULL, timeout=10)
    require(endpoint.startswith(b"unix:///"))
    info, = json.loads(sp.check_output(["docker", "image", "inspect", image],
                                       stderr=sp.DEVNULL, timeout=10))
    require(not info["Config"].get("Volumes"))
    require(re.fullmatch("sha256:[a-f0-9]{64}", info["Id"]))
    return info["Id"]


def check(image, archive, command):
    name = "parity-private-" + uuid.uuid4().hex
    args = ["docker", "run", "--pull=never", "--rm", "-i", "--name", name,
            "--network=none", "--read-only", "--cap-drop=ALL", "--user=65534:65534",
            "--security-opt=no-new-privileges", "--log-driver=none", "--pids-limit=128",
            "--memory=512m", "--memory-swap=512m", "--cpus=1",
            "--tmpfs=/work:rw,nosuid,nodev,size=128m,mode=1777", "--workdir=/work",
            "--env=HOME=/work", "--env=TMPDIR=/work", "--entrypoint=/bin/sh", image,
            "-c", 'tar -xf - || exit 72; exec /bin/sh -c "$1"', "test", command]
    try:
        proc = sp.run(args, input=archive, timeout=90, stdout=sp.DEVNULL, stderr=sp.DEVNULL)
    except sp.TimeoutExpired:
        sp.run(["docker", "rm", "-f", name], timeout=10, stdout=sp.DEVNULL, stderr=sp.DEVNULL)
        raise
    require(proc.returncode in (0, 1))
    return proc.returncode == 0


def evaluate(repo, patch, allowed, image, accept, regress):
    image = image_id(image)
    before, after, count = snapshots(repo, patch, allowed)
    baseline, candidate = [dict(acceptance=check(image, data, accept),
                                regression=check(image, data, regress)) for data in (before, after)]
    status = "passed" if all(candidate.values()) else "failed"
    if baseline["acceptance"] or not baseline["regression"]:
        status = "invalid_baseline"
    return dict(status=status, files_changed=count, baseline=baseline, candidate=candidate)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repo", type=Path)
    parser.add_argument("patch", type=Path)
    parser.add_argument("--allow", action="append", required=True)
    for name in ("image", "accept", "regress"):
        parser.add_argument("--" + name, required=True)
    args = parser.parse_args()
    try:
        with args.patch.open("rb") as stream:
            result = evaluate(args.repo, stream.read(1024 * 1024 + 1), set(args.allow),
                              args.image, args.accept, args.regress)
    except (OSError, ValueError, UnicodeError, sp.SubprocessError, tarfile.TarError, KeyError):
        result = dict(status="ungraded")
    print(json.dumps(result))
    return {"passed": 0, "failed": 1}.get(result["status"], 2)


if __name__ == "__main__":
    raise SystemExit(main())
