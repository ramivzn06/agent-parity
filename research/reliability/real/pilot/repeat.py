"""One fixed extension per fresh output folder, with at most two workers."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess as sp
import sys

HERE = Path(__file__).resolve().parent
MODELS = ["gpt-6.3-astra", "gpt-6.2-astra", "gpt-6.2-sol"]


def run(key):
    model, repeat = key
    folder = Path(sys.argv[2]) / f"{model}-{repeat}"
    print(folder.name, "start", flush=True)
    proc = sp.run([sys.executable, "-B", str(HERE/"run.py"), sys.argv[1], str(folder), model],
                  stdout=sp.DEVNULL, stderr=sp.DEVNULL)
    if proc.returncode:
        folder.mkdir(exist_ok=True)
        (folder/"error.txt").write_text("CLI or preflight failed. No retry.\n")
    print(folder.name, proc.returncode, flush=True)


if __name__ == "__main__":
    Path(sys.argv[2]).mkdir()
    with ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(run, [(m, i) for i in [1, 2, 3] for m in MODELS if i != 1 or m != MODELS[0]]))
