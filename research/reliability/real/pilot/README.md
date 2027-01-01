# pytest-dev__pytest-8952 · Autonomous pilot / Essai autonome

[Source](https://github.com/pytest-dev/pytest/tree/6d6bc97231f2d9a68002f1d191828fd3476ca8b8) · [MIT](UPSTREAM-LICENSE.txt) · [Observation](observation.json) · [Patch](candidate.patch) · [Original script / Script original](graded.json) · [Offline variant / Variante locale](local.json)

## English

One Codex session requested gpt-6.3-astra and changed two production files in 50.789 seconds. The issue asked for warning-count assertions in pytest. The model added optional warnings to assert_outcomes and a separate assert_warnings. The CLI reported one error event but completed the turn. Only event types, usage, requested model, CLI version and patch metadata were retained. No raw session or account data is published. This is a requested model ID, not independent proof of backend identity.

Both pairs used the same patch and pinned Linux amd64 Docker image on Apple Silicon. One target check failed before and passed after. The other 52 tracked checks passed both times. The original evaluation script produced network errors under isolation and remains **ungraded**. We then replaced only the editable pip installation with the existing image dependencies, an explicit source path and a check of the imported module. This separate offline protocol **passed** with the same test outcomes. We retained both observations. This is one ticket, no official SWE-bench score, and the full pytest suite was not run.

A pinned Git archive was indexed in a new repository without prior commits. A named macOS Codex profile restricted file access, blocked the user home and sibling temporary files in a preflight check, and allowed workspace edits. The agent received the public problem and maintenance instructions without a reference solution or grading tests. A subscription guard ran before inference. Use only a disposable machine without private files or paid credits. Replay verifies the recorded outcomes, not provider identity or timing.

## Français

Une session Codex a demandé gpt-6.3-astra et modifié deux fichiers de production en 50,789 secondes. Le ticket portait sur le comptage des avertissements dans pytest. Le modèle a ajouté le paramètre facultatif warnings à assert_outcomes et une méthode assert_warnings. Le client a signalé un événement d’erreur avant de terminer. Les données publiées excluent les échanges bruts et les informations du compte. L’identifiant demandé ne certifie pas le modèle réellement utilisé par le fournisseur.

Les deux paires de conteneurs utilisent la même image Linux amd64 sur Apple Silicon et le même correctif. Le test ciblé échoue avant la modification et réussit ensuite. Les 52 contrôles de non-régression passent dans les deux cas. Des erreurs réseau empêchent de noter le premier essai. Pour le second, nous avons remplacé uniquement l’installation via pip par les dépendances existantes de l’image, un chemin source explicite et une vérification du module importé. Cette variante locale réussit avec les mêmes résultats. Aucun score officiel SWE-bench ne découle de cet essai unique. La suite pytest complète n’a pas été exécutée.

L’agent a reçu le problème public et les consignes dans une copie sans historique. Un profil macOS a autorisé les modifications dans le dossier de travail. Un contrôle préalable a vérifié le blocage de la lecture dans le dossier personnel et hors du dossier de travail temporaire. Le quota inclus a été vérifié avant l’appel. Utiliser une machine jetable sans fichiers privés ni crédits payants. La relecture contrôle les résultats enregistrés, sans authentifier le fournisseur ni la durée.

## Replay / Relecture

From this directory / Depuis ce dossier

```sh
node verify.mjs
```

Optional Docker rerun after [dataset setup](../README.md). Téléchargement de l’image facultatif après [préparation des données](../README.md).

```sh
docker pull --platform linux/amd64 swebench/sweb.eval.x86_64.pytest-dev_1776_pytest-8952@sha256:7dbb84ca869b9676e453614ecbfc6c92ff1c20fb007469089aeaf179e3f69e07
docker tag sha256:7dbb84ca869b9676e453614ecbfc6c92ff1c20fb007469089aeaf179e3f69e07 swebench/sweb.eval.x86_64.pytest-dev_1776_pytest-8952:latest
uv run --python 3.12 --with swebench==5.0.2 python -B ../track.py /tmp/full-test.parquet --evaluate pytest-dev__pytest-8952 --patch candidate.patch --agent gpt-6.3-astra
uv run --python 3.12 --with swebench==5.0.2 python -B offline.py /tmp/full-test.parquet
```

A fresh model run consumes included quota and may differ. Un nouvel essai consomme du quota inclus et peut produire un autre résultat.

```sh
uv run --python 3.12 --with swebench==5.0.2 python -B ../track.py /tmp/full-test.parquet --prompt pytest-dev__pytest-8952 > issue.json
python3 -B run.py issue.json fresh-output
```

## Exploratory extension / Extension exploratoire

[All nine observations / Les neuf observations](summary.json)

After inspecting the first result, we extended the same ticket to three repeats per requested model. This extension was not preregistered. The initial GPT-6.3 Astra attempt counts as run 1. Eight additional sessions used the same issue, source revision, effort and sandbox policy. Up to two agent sessions ran concurrently, so wall time depends on contention. We did not retry failed sessions. Each submitted patch received its own baseline and candidate containers with the same offline-local-source-v1 adaptation. The official evaluation script was run only on the initial pilot. The public issue suggests assert_warnings(count=1). The benchmark targets warning counts through assert_outcomes. The first Sol patch added the suggested separate helper but failed the targeted check. This gap matters when interpreting the score. Passing does not establish that every requested API variation works. The three repeats per model do not represent three independent tickets.

Après le premier résultat, nous avons étendu les essais à trois répétitions par modèle demandé. Cette extension n’a pas été préenregistrée. Le premier essai GPT-6.3 Astra compte comme répétition 1. Les huit sessions supplémentaires reprennent le même ticket, la même révision, le même effort et les mêmes restrictions. Deux sessions ont pu se dérouler en parallèle. Leurs durées dépendent donc de la charge de la machine. Les sessions en échec ne sont pas relancées. Chaque correctif soumis est comparé à la version initiale dans deux nouveaux conteneurs avec la même adaptation hors ligne. Seul le premier essai utilise aussi le script officiel. Le ticket public propose assert_warnings(count=1). Le test cible les avertissements via assert_outcomes. Le premier correctif Sol ajoute bien la méthode suggérée mais échoue au test ciblé. Cette différence limite l’interprétation du score. Les répétitions ne constituent pas des tickets distincts.

The extension consumes eight sessions from an included subscription. Export the prompt as above, use a fresh folder and inspect each resulting patch before grading. L’extension consomme huit sessions incluses dans l’abonnement. Exporter le ticket comme indiqué plus haut, choisir un dossier neuf et examiner chaque correctif avant les tests.

```sh
python3 -B repeat.py issue.json fresh-runs
uv run --python 3.12 --with swebench==5.0.2 python -B offline.py /tmp/full-test.parquet fresh-runs/gpt-6.2-astra-1
```

## Post hoc check / Contrôle complémentaire

[Example results / Résultats de l’exemple](example.json)

After observing a difference between the public request and the benchmark, we added a separate diagnostic. A real RunResult parses a synthetic summary with one warning. Each patch must accept assert_warnings(count=1) and raise AssertionError for count=2. This limited check does not exercise a live subprocess and is not included in the benchmark score. It uses a fresh offline container per patch with the same recorded image.

Après avoir constaté un écart entre le ticket public et le test de référence, nous avons ajouté un contrôle distinct. Un véritable objet RunResult lit un résumé simulé contenant un avertissement. Chaque correctif doit accepter assert_warnings(count=1) et lever AssertionError pour count=2. Ce contrôle ne lance pas de processus pytest et ne modifie pas le score de référence. Chaque correctif passe dans un nouveau conteneur hors ligne avec la même image.

```sh
python3 -B example.py
```
