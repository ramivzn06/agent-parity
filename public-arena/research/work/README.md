# Agent Parity · Autonomous work / Travail autonome

[English dashboard](https://ramivzn06.github.io/agent-parity/research/work/?lang=en) · [Tableau en français](https://ramivzn06.github.io/agent-parity/research/work/?lang=fr) · [Ticket & results](report.json) · [Patch](change.patch) · [Raw trials](trials/)

## English

Can an agent fix a callback leaking into CSS classes? Each run restores the full [clsx source tree](https://github.com/lukeed/clsx/tree/ead41a3a348ad62b173999731031415c50ac8f74) from [snapshot.json](snapshot.json) without Git history, adds AGENTS.md and gives the model the ticket, rules and file list. [MIT license](UPSTREAM-LICENSE.txt). Git tree ID f90692757f5bcae6cd0bab8bfccb017ca1a036ef.

The agent has ten turns to read, replace one guard, test and submit. The structured grammar allows reading src/index.js and editing line 3, 4 or 11 using simple type or truthiness expressions. The model writes the condition. No candidate patch, shell, reference fix or independent test code is supplied. The harness compiles only the pinned template with a validated expression. Do not use it to run arbitrary repositories or untrusted code.

TEST runs 47 original assertions through a minimal Tape adapter against source instead of the bundle, plus one callback example. All 47 passed even before the fix. Final grading also requires 12 ticket cases, 16 regression cases, correct scope and the complete workflow. These tests are public here and withheld during inference. They cannot rule out every regression.

Trials 1–4 failed at temperature 0. Trial 1 used free text commands, trial 2 added step reminders, trial 3 added a command grammar and trial 4 repeated a concrete example. Trials 5 and 6 used the fourth protocol at temperature 0.75 with the same seed. Both produced the same passing patch. The dashboard shows trial 5. This is one guided task with iterative tuning. It cannot establish a general success rate or rule out prior exposure to this public bug.

## Français

L’agent doit empêcher une fonction d’apparaître dans les classes CSS. Chaque essai repart de tous les fichiers de la révision de clsx indiquée plus haut, sans historique Git. Le banc ajoute AGENTS.md et transmet le ticket, les consignes et la liste des fichiers.

En dix tours au maximum, le modèle doit lire le fichier, écrire une condition, lancer les tests puis soumettre sa modification. En mode structuré, il peut lire src/index.js et modifier la ligne 3, 4 ou 11 avec des comparaisons de types et des opérateurs logiques. Il ne reçoit ni solution candidate ni correction historique. Il ne dispose pas de terminal. Le programme limite la compilation à une expression validée dans un fichier connu. Ne pas exécuter de code arbitraire avec cet outil.

TEST vérifie un exemple et 47 assertions d’origine avec un adaptateur Tape minimal sur le code source. Ces 47 assertions passaient déjà avant la correction. La validation finale impose aussi 12 cas propres au ticket, 16 contrôles de non-régression, le respect du périmètre et toutes les étapes. Les tests indépendants sont publics ici et restent hors du contexte du modèle. Ils ne couvrent pas tous les risques de régression.

Les essais 1 à 4 ont échoué à température 0. Après les commandes libres, nous avons ajouté successivement un rappel des étapes, un format de commande imposé et un exemple concret. Les essais 5 et 6 ont repris le quatrième protocole à température 0,75 avec la même graine. Les deux ont produit le même correctif. Le tableau présente le cinquième. Ce cas guidé, ajusté au fil des essais, ne donne aucun taux de réussite général. Le modèle a pu rencontrer ce bug public pendant son entraînement.

## Replay offline / Vérifier hors ligne

Node.js 20+ · Run from this directory / Depuis ce dossier

```sh
node verify.mjs
node --test work.test.mjs
```

Replay checks the recorded actions and scores. It cannot authenticate the model. Rejouer les actions vérifie les scores sans certifier l’identité du modèle.

## Live run / Nouvel essai local

[Qwen2.5-Coder 3B Q4_K_M and SHA-256](model.json) · llama.cpp b12110-cd959bae9 · seed 42 · 128 tokens per turn / par tour

```sh
# Terminal 1
llama-server -m 3.gguf --host 127.0.0.1 --port 19473 -np 1 -c 4096 --alias Qwen --reasoning off
# Terminal 2
node run.mjs 19473 Qwen ./new-run feedback
```

Use a new directory each time. Exit 0 means pass. Inspect answers.json, report.json and change.patch. Hardware and runtime may affect inference.

Utiliser un dossier neuf à chaque essai. Le code de sortie 0 indique une réussite. Consulter answers.json, report.json et change.patch. Le résultat peut varier selon le matériel et le moteur.
