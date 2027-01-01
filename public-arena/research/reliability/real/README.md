# Autonomous 100

[100 tickets](tickets.json) · [SWE-bench test split](https://huggingface.co/datasets/SWE-bench/SWE-bench/tree/c6fe717fd7a4c3ac1daa4055a4fd082c6a1d28a2/data) · [Paper](https://arxiv.org/abs/2310.06770) · [Docker safety / Précautions](../../autonomous/sandbox/)

## English

The 300 Lite patches each touched a single file. Only 71 of the 500 Verified patches touched multiple files before filtering. This independent selection therefore uses the full test split. No runs or official scores are implied.

478 historical patches met the selection criteria. They modify at least two existing Python files under package roots, satisfy the local patch policy, and have both target and preservation labels. We estimate change size as lines added and deleted plus 20 per file beyond two. The weight is a design choice. The level measures historical patch size, not actual difficulty. Sort by this value then instance ID, divide into five equal-frequency bands, and take 20 per band using round-robin alphabetical repositories and ascending SHA-256 of IDs within each repository. The 100 selected fixes span 12 repositories and two to nine files. A correct alternative might change fewer files.

Keep the reference dataset and pull request links away from agents. Supply only the prompt export and a clean source snapshot of the indicated commit without history. Problem text is public and potentially familiar to models. Prepare the official per-ticket image in a disposable local Docker environment before grading. The adapter checks both the baseline and a submitted patch under isolation. It never downloads images. Exit 0 means passed, 1 means failed and 2 means ungraded when a report is produced. Any missing report is an infrastructure error.

## Français

Les 300 correctifs Lite ne modifient chacun qu’un fichier. Seuls 71 des 500 correctifs Verified en modifient plusieurs avant filtrage. Cette sélection indépendante utilise donc la version complète de SWE-bench. Le catalogue ne constitue pas un résultat d’exécution.

478 correctifs historiques répondent aux critères. Ils modifient au moins deux fichiers Python existants dans les modules de production, respectent les restrictions locales et disposent de tests ciblés et de non-régression. Nous additionnons les lignes ajoutées et supprimées, puis ajoutons 20 points par fichier au-delà du deuxième. Cette pondération est conventionnelle. Le niveau estime l’ampleur du changement historique. La difficulté réelle reste à mesurer. Après tri par score puis identifiant, nous formons cinq groupes par quantile. Dans chaque groupe, nous retenons 20 tickets en alternant les dépôts par ordre alphabétique et en triant leurs identifiants par empreinte SHA-256. Les 100 correctifs retenus concernent 12 dépôts et modifient de deux à neuf fichiers. Une autre solution valide peut modifier moins de fichiers.

Conserver les solutions et les liens des demandes de fusion hors de portée des agents. Transmettre uniquement le ticket exporté et une copie du code à la révision indiquée sans historique Git. Les modèles peuvent connaître ces problèmes publics. Préparer l’image officielle du ticket sur une machine Docker jetable. Le programme compare la version initiale au correctif en isolation. Il ne télécharge aucune image. Si un rapport est produit, le code 0 indique une réussite, 1 un échec et 2 une absence de note. Un rapport manquant signale une erreur d’infrastructure.

## Reproduction

From this directory / Depuis ce dossier

```sh
node verify.mjs
curl -fL https://huggingface.co/datasets/SWE-bench/SWE-bench/resolve/c6fe717fd7a4c3ac1daa4055a4fd082c6a1d28a2/data/test-00000-of-00001.parquet -o /tmp/full-test.parquet
uv run --python 3.12 --with swebench==5.0.2 python -B track.py /tmp/full-test.parquet
uv run --python 3.12 --with swebench==5.0.2 python -B track.py /tmp/full-test.parquet --prompt django__django-13512
uv run --python 3.12 --with swebench==5.0.2 python -B track.py /tmp/full-test.parquet --evaluate django__django-13512 --patch model.patch --agent local
```
