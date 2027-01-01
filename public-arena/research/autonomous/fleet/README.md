# Dedicated offline worker / Machine de test isolée

[Requests evidence / Résultats](requests.json) · [Patch](../evidence/requests2/model.patch) · [Docker setup / Installation](../sandbox/)

## English

Use a disposable Linux x86-64 Docker machine without secrets. Follow the sandbox setup to obtain the pinned evaluation dataset. Each job requires a preinstalled official image. No automatic pulls. Pin and verify the image digest before comparing runs. The runner accepts one regular INPUT/AGENT/INSTANCE.patch per agent and ticket. Keep the output private until reviewed. Test identifiers and agent names can reveal internal information.

The worker launches a clean baseline and candidate in separate containers, one at a time, without network or host mounts. It checks the original Git commit and tree, accounting for an official SWE-bench setup commit. Containers have two CPUs, 4 GiB memory, a 256-process ceiling and a 600-second timeout. Set a disk quota on the worker. The launch window controls new starts only. A running job can finish after the deadline. The output is append-as-completed JSONL in a new file. Exit codes are 0 for passes, 1 for a graded failure and 2 for incomplete or ungraded runs.

The existing Qwen patch was tested on Docker Desktop with Linux amd64 emulation. Both runs had identical labels. All 8 target cases and 52 of 133 preservation cases failed. DNS lookups for httpbin.org failed because networking was disabled. The result is ungraded. Neither these failures nor unchanged test counts establish whether the patch fixes the ticket. Provide a reviewed offline fixture in a separate protocol before comparing agents. Do not grant the agent internet access. Raw log hashes identify the original runs. Logs contain nondeterministic timing and are not published.

## Français

Sur une machine Docker Linux x86-64 jetable, sans secrets, préparer le jeu de tests indiqué dans le guide ci-dessus. Installer chaque image officielle à l’avance et vérifier son empreinte. Placer un fichier ordinaire par agent et par ticket dans INPUT/AGENT/INSTANCE.patch. Relire le rapport avant diffusion. Les noms des agents et des tests peuvent révéler des informations internes.

Le programme vérifie la révision Git d’origine et son arborescence. Il lance successivement deux conteneurs distincts, sans réseau ni dossier partagé, pour la référence puis le correctif. Chaque conteneur dispose de deux processeurs, de 4 Gio de mémoire, de 256 processus et de 600 secondes au maximum. Prévoir un quota de disque. La fenêtre de lancement interdit tout nouveau démarrage une fois le délai atteint. Le dernier conteneur peut finir après ce délai. Le programme écrit chaque résultat dans un nouveau fichier JSONL. Codes de sortie 0 pour une réussite, 1 pour un échec mesuré et 2 pour une évaluation incomplète ou sans note.

Nous avons testé le correctif de Qwen dans Docker Desktop avec émulation Linux amd64. Les mêmes tests ont échoué avec et sans le correctif, soit 8 sur 8 pour le ticket et 52 sur 133 pour la non-régression. Le réseau désactivé empêchait de résoudre le nom httpbin.org. Les essais restent sans note. Pour comparer ces agents, il faudra préparer un service de test hors ligne dans un protocole distinct. Les empreintes identifient les journaux bruts, qui contiennent des durées variables et ne sont pas publiés.

## Replay / Reproduction

From autonomous/ · Depuis autonomous/

```sh
docker pull --platform linux/amd64 swebench/sweb.eval.x86_64.psf_1776_requests-2317@sha256:c6b5c8846507b5e48e307decca28dbdfa4f5ef17070c1087aacde765e8c4b178
docker tag swebench/sweb.eval.x86_64.psf_1776_requests-2317@sha256:c6b5c8846507b5e48e307decca28dbdfa4f5ef17070c1087aacde765e8c4b178 swebench/sweb.eval.x86_64.psf_1776_requests-2317:latest
mkdir -p input/Qwen2_5-Coder-3B
cp evidence/requests2/model.patch input/Qwen2_5-Coder-3B/psf__requests-2317.patch
uv run --python 3.12 --with swebench==5.0.2 python -B -m fleet.batch /tmp/lite-eval.parquet input report.jsonl --limit 1 --minutes 30
python3 -B -m unittest fleet.test_batch
```
