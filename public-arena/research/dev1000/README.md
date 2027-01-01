# Dev1000 v1 · [tasks.json](tasks.json)

## Français

Dev1000 contient 1 000 questions de lecture de code, réparties en 50 familles de 20 entrées distinctes. Chaque question présente un extrait concret et trois sorties possibles. Le modèle doit répondre par une seule lettre majuscule, A, B ou C. Les questions sont en anglais pour garder une consigne commune à tous les modèles.

Utilisez les 200 questions de calibrage pour choisir la formulation des consignes. Figez ce choix avant de tester les 800 questions restantes. Aucune famille ne figure dans les deux ensembles. Les réponses sont publiques. La séparation évite de calibrer et de mesurer sur les mêmes familles, mais elle ne garantit pas que le modèle ignore les solutions.

Le jeu évalue la prédiction du résultat de programmes courts. Il ne contient pas 1 000 tickets issus de dépôts indépendants. Les cas TypeScript portent sur le comportement à l’exécution après effacement des types. Les cas React simulent les mises à jour d’état et le calcul des données affichées sans DOM. Les cas API utilisent des transformations locales. Les cas de test modélisent des mécanismes comme les horloges simulées et les seuils de couverture.

## English

Dev1000 is a code-reading benchmark. It contains 50 program families with 20 distinct inputs each. Every question asks for the output of a concrete snippet and supplies three candidate JSON values. Return a single uppercase letter A, B or C.

Use the 200 training cases for prompt selection and freeze the choice before evaluating the 800 test cases. The splits share no family IDs. Public answer keys enable replay but cannot rule out memorization. Report the exact subset, per-domain scores and format failures. A score from a sample should always include its denominator.

This is a set of synthetic tasks, not 1,000 independent issue reports. TypeScript cases measure runtime behavior shared with JavaScript after type erasure. React cases exercise pure updater, reducer and selector logic without a DOM. API cases exercise local transformations rather than live requests. Test cases simulate patterns such as fake timers and coverage thresholds.

| Domain | Families | Train | Test | Execution |
| --- | ---: | ---: | ---: | --- |
| typescript | 9 | 40 | 140 | Node.js |
| python | 9 | 40 | 140 | Python 3 |
| react | 8 | 40 | 120 | Node.js |
| sql | 8 | 40 | 120 | SQLite |
| api | 8 | 20 | 140 | Node.js |
| tests | 8 | 20 | 140 | Node.js |
| **Total** | **50** | **200** | **800** | |

## Vérifier hors ligne / Verify offline

Node.js 20+ and CPython 3.9+ with standard SQLite support. From the repository root:

```sh
python3 public-arena/research/dev1000/generate.py --check
```

The check regenerates all tasks in memory and compares every byte with the published JSON. It uses only fixed, reviewed fixture programs. No code from a downloaded dataset or model response is executed. Run without `--check` to rewrite the local dataset after reviewing changes.

The generator runs a reference implementation and two counterfactual implementations on each input. For example, a null-handling case compares nullish coalescing, a truthiness fallback and filtering. The generator rejects inputs when any two candidate outputs coincide. It replays every rendered Node.js expression before publication. Source formatting of JS functions is part of each prompt. Treat formatting changes as a dataset revision.

Each entry has `id`, `domain`, `family`, `split`, `prompt`, `choices` (three serialized JSON strings) and `expected` (one uppercase letter). Only send the prompt and labeled choices to the model. The distribution of A/B/C is 67/67/66 for training and 266/267/267 for evaluation.

SHA-256 · `dce21cb8afa76df33ca097459d759cc8e6d69ff26a22ba50b10068e3e096a82f`
