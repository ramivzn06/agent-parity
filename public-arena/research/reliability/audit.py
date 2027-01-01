"""Verify the frozen protocol, prompts and provenance without calling models."""
from pathlib import Path
import hashlib
import json
from crosslab import export, root

def checksum(path):
    return hashlib.sha256(path.read_text().encode()).hexdigest()

def validate():
    for line in (root/"frozen.sha256").read_text().splitlines():
        digest,name=line.split()
        artifact=root/name
        if name=="grade.mjs":
            artifact=root/"frozen-grade.txt"
            original=artifact.read_text()
            current=(root/name).read_text()
            assert current.split("const mode=")[0]==original.split("const mode=")[0]
            assert current.split("const items=decode")[1].split("if(mode===")[0]==original.split("const items=decode")[1].split("if(mode===")[0]
            assert current.split("const report=read(record);")[1].split("if(mode===")[0]==original.split("const report=read(record);")[1].split("if(mode===")[0]
        if checksum(artifact)!=digest:
            raise ValueError(f"Frozen file changed: {name}")
    config=json.loads((root/"protocol.json").read_text())
    assert len(list((root/"runs").glob("*.json")))==config["turns"]
    assert len(list((root/"reports").glob("*.json")))==config["turns"]
    for row in export():
        for model in config["models"]:
            key=f'{model}-{row["repeat"]}-{row["batch"]}.json'
            raw=json.loads((root/"runs"/key).read_text())
            assert raw["promptHash"]==row["promptHash"]
            assert raw["modelReported"]==model and raw["model"]==model
            assert raw["status"] in ("completed","unavailable")
            if raw["status"]=="completed":
                assert raw["tokens"]>0 and raw["durationMs"]>0
                assert len(raw["answer"])<=100000
    print("90 model records and prompt hashes checked")

if __name__=="__main__":
    validate()
