# SWE-bench Lite · Ticket catalog / Catalogue de tickets

[Dataset card at the pinned revision](https://huggingface.co/datasets/princeton-nlp/SWE-bench_Lite/blob/6ec7bb89b9342f664a54a6e0a6ea6501d3437cc2/README.md) · [Jimenez et al., SWE-bench](https://arxiv.org/abs/2310.06770) · [Metadata](tickets.json)

## English

The test split contains 300 issue–pull request pairs across 12 Python repositories. The card mentions 11. Counting distinct repo values in the pinned file yields 12. Each title is the first line of the issue description. The two counts refer to expected fixes (FAIL_TO_PASS) and existing behaviors to preserve (PASS_TO_PASS). No execution is implied. Six instances lack regression labels, so report regression coverage as unavailable for them.

The instance number identifies the **pull request**. Keep the PR and issue links out of model prompts to avoid leaking solutions. The optional GitHub lookup matches the title of a single closing issue to the first line of the problem statement. For Django it uses the ticket number in the PR title when it starts with “Fixed #”. We found 249 links. The other 51 are null. These matches are metadata inferences, not individual manual reviews.

The pinned card declares no dataset license. This index credits the original issue authors and SWE-bench maintainers. It contains titles and factual metadata only. The project license does not grant rights to third-party material. Review source terms before redistributing issue text or code.

## Français

La partition de test contient 300 paires ticket et demande de fusion. Le fichier compte 12 dépôts Python distincts, même si la fiche en indique 11. Le titre reprend la première ligne du ticket. Les compteurs indiquent les tests à corriger (FAIL_TO_PASS) et les comportements à préserver (PASS_TO_PASS). Ils ne prouvent aucune exécution. Pour six tickets, la couverture de non-régression est inconnue.

Le numéro de chaque instance correspond à la **demande de fusion**. Garder les liens hors du contexte du modèle pour éviter de révéler la solution. Nous avons rapproché les titres des tickets fermés sur GitHub de la première ligne du problème. Pour Django, nous avons aussi utilisé le numéro indiqué après « Fixed # » au début du titre de la demande de fusion. Le rapprochement automatique donne 249 liens. Les 51 autres valeurs restent nulles.

La fiche de cette révision ne précise aucune licence pour le jeu de données. Les titres proviennent des auteurs des tickets et les métadonnées de SWE-bench. La licence du projet ne couvre pas les contenus de tiers. Vérifier leurs conditions avant de republier les descriptions ou le code.

## Offline check / Vérification hors ligne

```sh
node verify.mjs
```

## Rebuild / Reconstruire le catalogue

From this directory, using the frozen links.json file. Depuis ce dossier avec les liens enregistrés dans links.json.

```sh
d=$(mktemp -d)
curl -fLsS https://huggingface.co/datasets/princeton-nlp/SWE-bench_Lite/resolve/6ec7bb89b9342f664a54a6e0a6ea6501d3437cc2/data/test-00000-of-00001.parquet -o "$d/test.parquet"
python3 -m venv "$d/env"
"$d/env/bin/pip" install duckdb==1.4.5
"$d/env/bin/python3" import.py "$d/test.parquet"
node verify.mjs
```

The importer verifies SHA-256 before parsing and excludes patches and hints. Optional `--refresh-links` requires authenticated GitHub CLI access and can change the output. Review differences before changing the pinned digest.

L’importateur vérifie le SHA-256 avant la lecture et exclut les correctifs et les indices. L’option `--refresh-links` nécessite une connexion à GitHub CLI et peut modifier le résultat. Examiner les différences avant de changer l’empreinte de référence.
