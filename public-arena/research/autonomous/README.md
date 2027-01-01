# Autonomous Arena

[English](https://ramivzn06.github.io/agent-parity/research/autonomous/?lang=en) · [Français](https://ramivzn06.github.io/agent-parity/research/autonomous/?lang=fr) · [Catalog / Catalogue](catalog/) · [Docker](sandbox/) · [Model hashes / Empreintes](models.json)

## English

Would you merge the change? On the [clsx ticket](../work/), none of six local runs met every condition. Each run gets a private temporary tree, ten calls, two editable files and no shell. The model chooses a guard and specifies a direct or nested callback, input and expected class. The harness writes the test template. The assertion must fail on the original and pass on the patch. A pass also requires all 12 independent checks, 16 regression checks and 47 historical assertions, TEST after the last edit and SUBMIT. API output is never executed as arbitrary code.

A suggests actions. B constrains the calls through the first TEST and adds a callback example. B was designed after observing A on the two smaller models. The same agent loop drives three Qwen sizes, one trial per combination, without human intervention during a run. Rejected calls, tests and submission indicate how far it got. There is no general ranking. Wall time excludes model loading and includes the local loop. Token counts sum the server's reported totals. Hardware and electricity costs are unknown. Raw traces are in evidence/. Replay checks outcomes, not inference timing or provenance.

The [catalog](catalog/) indexes 300 tasks. The optional Python runner can load 299 evaluation definitions. It excludes sympy__sympy-13177 due to inconsistent test metadata. Six tasks lack regression labels. The runner reads Python blobs up to 250 KB by commit, without checkout. The model sees the problem and limited source excerpts. It can read, replace unique text across files and submit. No shell, reference patch or grading data is exposed through these tools. Ten calls, no pre-submission tests. The optional grader runs separately. Use only a disposable isolated machine.

On psf__requests-2317, models 0 and 1 exhausted the budget. Model 2 submitted [this change](evidence/requests2/model.patch). The [alias](https://github.com/psf/requests/blob/091991be0da19de9108dbe5e3752917fea3d7fdc/requests/compat.py#L111) already resolves to str. Offline Docker failed on the same tests with and without the change. See [evidence](fleet/requests.json). No SWE-bench score is claimed.

## Français

Peut-on fusionner le correctif ? Sur [clsx](../work/), aucun des six essais ne remplit tous les critères. Chaque essai dispose de sa propre copie temporaire, de dix appels et de deux fichiers modifiables, sans terminal. Le modèle choisit une condition et précise un cas direct ou imbriqué, la classe en entrée et le résultat attendu. Le programme écrit le test à partir de ces valeurs. Il doit échouer avant et réussir après. Il faut aussi réussir 12 vérifications du ticket, 16 contrôles de non-régression et 47 assertions historiques, tester après la dernière modification et soumettre le résultat.

A suggère les étapes. B impose le format des actions jusqu’au premier TEST et ajoute un exemple. Nous avons conçu B après les essais A des deux petits modèles. Un même agent pilote trois tailles de Qwen, avec un essai par combinaison et aucune intervention humaine pendant chacun. Les refus, tests et soumissions indiquent le degré d’autonomie. Ces données ne permettent pas un classement général. La durée inclut la boucle locale et exclut le chargement du modèle. Les jetons sont les totaux du serveur. Le coût matériel et électrique reste inconnu. La relecture vérifie les résultats sans certifier la durée ni la provenance.

Le catalogue répertorie 300 tickets. Le moteur Python charge 299 définitions. Les tests de sympy__sympy-13177 divergent entre versions. Six tickets ne recensent aucun contrôle de non-régression. Le moteur lit les fichiers Python de 250 ko maximum à la révision indiquée, sans extraire le dépôt. Le modèle reçoit le ticket et des extraits de code. Il peut lire, remplacer du texte unique dans plusieurs fichiers et soumettre sa modification. Il dispose de dix appels, sans terminal, solution de référence ni tests avant soumission. La validation Docker facultative nécessite une machine isolée et jetable.

Sur psf__requests-2317, les modèles 0 et 1 ont épuisé leurs dix appels. Le modèle 2 a soumis un changement qui remplace un alias de str par str. Les deux essais Docker hors ligne échouent sur les mêmes tests. Voir les [preuves](fleet/requests.json). Aucun score SWE-bench n’est attribué.

## Offline / Hors ligne

From this directory / Depuis ce dossier

```sh
node catalog/verify.mjs
node verify.mjs
node --test arena.test.mjs
python3 -B -m unittest test_solve
python3 -B -m unittest discover -s sandbox
```

## Local inference / Inférence locale

Indices 0, 1, 2 = Qwen2.5-Coder 0.5B, 1.5B, 3B Q4_K_M. llama.cpp b12110-cd959bae9. Use a fresh output path / Choisir un chemin de sortie neuf.

```sh
# Terminal 1 · model 2 / modèle 2
llama-server -m 3.gguf --host 127.0.0.1 --port 19482 -np 1 -c 4096 --alias Qwen --reasoning off
# Terminal 2
node run.mjs 2 19482 new.json A
node run.mjs 2 19482 guided.json B
```

Download the evaluation parquet using [these instructions](sandbox/). Télécharger le fichier Parquet selon [ce guide](sandbox/). Keep it outside the model workspace / Garder les solutions hors de l’espace accessible au modèle.

```sh
git init requests
git -C requests fetch --depth=1 https://github.com/psf/requests.git 091991be0da19de9108dbe5e3752917fea3d7fdc
uv run --python 3.12 --with swebench==5.0.2 python solve.py psf__requests-2317 /tmp/lite-eval.parquet requests trial --model Qwen --port 19482
```

Python exit codes / Codes de sortie Python · 0 passed / réussite · 1 failed or no submission / échec ou absence de soumission · 2 ungraded / sans note. Add --grade only with the matching Docker image installed locally / Ajouter --grade uniquement avec l’image correspondante installée localement.
