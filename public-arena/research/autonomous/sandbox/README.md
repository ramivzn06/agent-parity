# Optional Docker grader · Évaluation Docker facultative

[Official evaluation protocol](https://www.swebench.com/SWE-bench/guides/evaluation/) · [Evaluation dataset](https://huggingface.co/datasets/SWE-bench/SWE-bench_Lite/tree/b0dde1093fe417d83b7184254edf8199c1f0dff5/data)

## English

Use a disposable Linux x86-64 Docker machine without secrets. The grader runs model code and upstream tests. A container shares its host kernel and cannot guarantee isolation from hostile code or prevent test-output spoofing. Do not mount credentials or use a production host.

Run the commands below from this directory. The first command downloads only the evaluation dataset. The second explicitly downloads a potentially large official image for one ticket. The grader itself requires a local image, records its ID and uses the official SWE-bench 5.0.2 evaluation script and grader. It does not expose a reference fix to the model. The evaluation parquet includes solutions, so keep it outside agent workspaces.

Use a git diff with ordinary edits to 1–32 existing files, up to 256 KiB. No renames, additions, deletions of files, hidden paths or common test paths. Git applies all changes together inside a fresh container. No host mounts or network. Limits are 2 CPUs, 4 GiB RAM, 256 processes, 600 seconds and 16 MiB of test output. The host should also enforce a disk quota.

The catalog and grading dataset have identical project, base commit and test lists on 299 tickets. The runner excludes sympy__sympy-13177 because its expected tests changed. Loading evaluation scripts does not mean running them. See [paired Docker trials](../fleet/).

Inspect FAIL_TO_PASS and PASS_TO_PASS in the JSON report. Exit 0 means resolved with no failures in either set, 1 means graded but unresolved, 2 means ungraded. Evaluation time excludes model inference. Cost and autonomy are unknown from a patch alone.

## Français

Utiliser une machine Docker Linux x86-64 jetable, sans secrets. Le conteneur partage le noyau de l’hôte. L’isolation ne garantit ni la résistance à du code hostile ni l’authenticité des journaux de tests.

Depuis ce dossier, télécharger le jeu de données puis l’image officielle du ticket choisi. L’image peut prendre plusieurs gigaoctets. Garder le fichier Parquet hors de l’espace accessible à l’agent car il contient les solutions. Le programme utilise uniquement une image locale, enregistre son identifiant et applique le protocole de notation de SWE-bench 5.0.2.

Le correctif Git peut modifier de 1 à 32 fichiers existants, dans une limite de 256 Kio. Les renommages, créations, suppressions de fichiers, chemins cachés et chemins de tests courants sont exclus. Git applique toutes les modifications ensemble dans un conteneur neuf sans réseau ni dossier partagé. Le conteneur dispose de 2 processeurs, 4 Gio de mémoire, 256 processus et 600 secondes. La sortie est limitée à 16 Mio. Prévoir un quota de disque sur l’hôte.

Les révisions et listes de tests concordent pour 299 tickets. Le programme exclut sympy__sympy-13177 car les tests attendus ont changé. Seul le chargement des scripts a été vérifié ici.

Le rapport JSON indique les corrections et les régressions. Le code de sortie 0 indique une réussite, 1 un échec mesuré et 2 une absence de note. La durée exclut la génération du correctif. Le coût et l’autonomie restent inconnus à partir du seul correctif.

## Example · Exemple

```sh
curl -fL https://huggingface.co/datasets/SWE-bench/SWE-bench_Lite/resolve/b0dde1093fe417d83b7184254edf8199c1f0dff5/data/test-00000-of-00001.parquet -o /tmp/lite-eval.parquet
docker pull swebench/sweb.eval.x86_64.astropy_1776_astropy-12907:latest
uv run --python 3.12 --with swebench==5.0.2 python evaluate.py astropy__astropy-12907 model.patch --agent local --dataset /tmp/lite-eval.parquet > result.json
```

Offline tests · Tests hors ligne

```sh
python3 -B -m unittest -v
```
