# Two-stage repair suite / Correctifs en deux étapes

[Tasks / Tickets](tasks.json) · [Reference implementations / Solutions de référence](reference.json)

## English

These 100 synthetic tickets cross ten input normalizers with ten sequence transformations. Each pair is a different two-file contract. It is not a sample of 100 independent open-source issues. The same producer, consumer and five canonical sequences recur across combinations. Splitting randomly by ticket would leak components between sets. Hold out entire producer and consumer families for transfer studies.

The first file converts mixed domain data into integers. The second consumes that sequence. Models should see only id, title, issue and the two buggy functions a and b. The grader checks both a(input) against mid and b(a(input)) against expected. The 500 acceptance rows and 470 regression rows include manual intermediate and final labels. The five difficulty tiers describe the intended complexity of stage B, with two transformations per tier. Actual difficulty may depend on stage A too. These tiers have no empirical calibration.

Run node emit.mjs from this folder to check counts, duplicate IDs, fixed expectations and byte-for-byte regeneration after newline normalization. The verifier executes only the local functions in generate.mjs. For every ticket the broken baseline and each one-sided reference fail acceptance, while the combined reference passes. All four variants must preserve the regression cases. Only use node emit.mjs --write for a new dataset version. Keep model submissions outside these trusted modules.

## Français

Les 100 tickets synthétiques combinent dix règles de normalisation et dix transformations de séquences. Chaque paire définit un contrat entre deux fichiers. Les composants et les cinq séquences de référence se répètent. Ces résultats ne représentent donc pas cent problèmes indépendants observés dans des projets libres. Pour mesurer la généralisation, réserver des familles entières de chaque étape à l’évaluation.

Le premier fichier convertit les données métier en nombres entiers. Le second transforme la suite obtenue. Le modèle reçoit uniquement l’identifiant, le titre, la consigne et les fonctions défectueuses a et b. Le correcteur vérifie la sortie intermédiaire et la sortie finale. Les 500 cas d’acceptation et les 470 cas de non-régression reposent sur des valeurs attendues établies séparément. Les cinq niveaux regroupent chacun deux transformations selon la difficulté estimée de la seconde étape. La première étape peut aussi peser sur le résultat. Cette échelle reste à étalonner.

Depuis ce dossier, lancer node emit.mjs pour vérifier les effectifs, les identifiants, les valeurs attendues et la reproduction des fichiers après normalisation des fins de ligne. Le programme exécute uniquement les fonctions locales de generate.mjs. Chaque version initiale et chaque correctif de référence limité à un fichier échouent aux tests d’acceptation. Le correctif complet réussit. Les quatre variantes doivent réussir les tests de non-régression. Réserver node emit.mjs --write à une nouvelle version du jeu de données. Garder les soumissions des modèles à l’écart de ces modules.
