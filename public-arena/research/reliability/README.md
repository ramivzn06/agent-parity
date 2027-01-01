# Reliability Index · Native 100 + Autonomous 100

[English dashboard](https://ramivzn06.github.io/agent-parity/research/reliability/?lang=en) · [Tableau en français](https://ramivzn06.github.io/agent-parity/research/reliability/?lang=fr) · [Report / Rapport](REPORT.md) · [Autonomous pilot / Essais autonomes](real/pilot/) · [Raw answers / Réponses](runs/) · [Docker evidence / Preuves](reports/)

## English

**Native 100** measures constrained pairs of JavaScript functions. Each case combines one normalization bug with one sequence-processing bug. The two files are represented as expressions, with an explicit intermediate contract. Read the [dataset notes](suite/) before interpreting levels. Ten producer rules and ten consumer rules recur across the grid. The suite has 500 acceptance inputs and 470 regression controls. Single-sided fixes fail the controls for completeness. The original source and reference repairs were also checked in Docker. Passing these tests cannot establish correctness on arbitrary inputs.

**Design.** The inputs, runner and primary grading rules were committed locally at 0b1e5c9 before generation. This is a local freeze without independent preregistration. The original scorer is preserved in frozen-grade.txt. Later plumbing skips incomplete files during collection and supports external batches. The audit checks the frozen hashes and unchanged scoring functions. Only the task IDs, titles, instructions and buggy functions are sent. Test values and reference repairs stay outside the prompt.

Each of the three OpenAI model identifiers receives the same ten batches of ten tickets, three times. Each batch contains one task from each producer and one from each consumer. The second pass reverses batch order. Model order rotates. A fresh ephemeral Codex thread handles each batch, at medium effort, through ChatGPT Pro. Four local workers can overlap. No provider API key is used. The existing quota guard checks subscription status and the absence of paid credits before each turn. The cap for additional purchases is €0. The CLI reports a model identifier, not a verifiable weight revision. Repeated answers can share backend infrastructure and caches. A batch is one generation, so counting 900 independent generations would overstate the evidence.

**Reliability Index** reports four dimensions. A pass requires both expressions to change, every intermediate and final value to match and all controls to stay green. A syntactically broken program fails its checks. Missing, duplicate or structurally unusable submissions count as failures and cannot enter the regression denominator. A regression means at least one failing preservation case on an evaluable submission. Stability measures the fraction of complete triplets with identical verdicts, including repeated failures. The 3/3 column counts only three successes. Transport failures are reported separately. Use the paired observations, avoid interpreting small gaps as a general ranking. Levels reflect the intended complexity of the second stage, not calibrated difficulty.

**Exploratory analysis.** After early near-perfect results, we added [two unseen inputs per ticket](stress.mjs) and replayed the same answers. No model was queried again for this analysis. Cases include wider numeric ranges, Unicode, decimal ties and repeated runs. A separate worker preserves negative zero for the two contracts that forbid it. The original JSON transport serializes that value as zero. Primary scores remain unchanged. The supplementary test oracle checks its consumer logic against the 970 original expectations. The [breakdown](stress.json) is exploratory and should be confirmed on future data.

**Autonomous 100** is a distinct [catalog](real/) of 100 real historical tickets from 12 projects. Each selected reference patch touched 2–9 production files. The [pytest pilot](real/pilot/) evaluates one ticket using actual checkouts. It uses a documented offline variant because the original installation tried to access the network. These results do not constitute an official SWE-bench score. They are excluded from Native 100.

**Cross-Lab.** Only OpenAI was measured. Included native access was not established for Anthropic, Google or xAI. The local exchange tool exports the same requests and scores submissions without contacting providers. Identity is self-declared. External records stay separate. Do not mount credentials or private repositories. Run untrusted submissions only on a disposable, isolated host. Docker shares its kernel with the host. A VM context alone is not a security boundary.

## Français

**Native 100** mesure des corrections sur deux fonctions JavaScript. Chaque ticket associe un défaut de normalisation et un défaut de traitement de séquence. Les deux fichiers sont représentés par des expressions. Dix règles de chaque étape sont réutilisées. Le [jeu de données](suite/) comprend 500 cas ciblés et 470 contrôles de non-régression. Les correctifs partiels échouent aux tests. Les versions initiales et les références ont également été vérifiées dans Docker. Les cinq niveaux reflètent la complexité attendue de la deuxième fonction. Ils ne sont pas étalonnés.

**Méthode.** Le commit local 0b1e5c9 fixe les entrées, le lanceur et les règles de notation avant la génération. Il ne s’agit pas d’un préenregistrement indépendant. Le fichier frozen-grade.txt conserve la version initiale. Les changements ultérieurs concernent la collecte des fichiers en cours d’écriture et les lots externes. Le contrôle vérifie les empreintes des fichiers et les fonctions de notation.

Chaque modèle OpenAI reçoit les mêmes dix lots de dix tickets à trois reprises. Chaque lot couvre les dix familles des deux étapes. La deuxième série inverse les lots et l’ordre des modèles change à chaque série. Chaque lot dispose d’une session Codex éphémère avec un effort de raisonnement moyen. Quatre sessions peuvent se chevaucher. Seuls les énoncés et les fonctions à corriger sont transmis. Les solutions et les tests restent hors du contexte. La campagne utilise le quota ChatGPT Pro existant, sans clé API ni achat. Le programme contrôle le quota et les crédits avant chaque appel. Le serveur identifie le modèle sans certifier la version exacte de ses poids. Les 900 observations proviennent de 90 générations par lots et partagent des composants.

**Indice de fiabilité.** Pour réussir, il faut changer les deux fonctions et produire toutes les valeurs intermédiaires et finales attendues. Une erreur de syntaxe fait échouer les tests. Une remise absente, dupliquée ou inexploitable compte comme échec et reste exclue du taux de régression. Ce taux donne la part des soumissions évaluables qui cassent au moins un comportement existant. La stabilité compte les verdicts identiques sur les trois essais, y compris trois échecs. La colonne 3/3 compte uniquement trois réussites. Les appels indisponibles restent séparés. Un petit écart ne suffit pas à classer les modèles en général.

**Analyse exploratoire.** Après les premiers résultats presque parfaits, nous avons ajouté deux séries inédites par ticket. Les mêmes réponses sont rejouées sans nouvel appel. Les cas couvrent notamment les grands nombres, Unicode et les arrondis. Le contrôle supplémentaire préserve le zéro négatif pour les deux consignes qui l’interdisent. La sérialisation JSON initiale le convertit en zéro. Cette analyse ne change pas les notes principales. Les calculs de la seconde fonction ont été vérifiés contre les 970 résultats attendus. Les [résultats complémentaires](stress.json) demandent une confirmation sur de nouvelles données.

**Autonomous 100** réunit [100 tickets historiques](real/) de 12 projets. Leurs correctifs d’origine ont modifié de 2 à 9 fichiers de production. L’[essai autonome sur pytest](real/pilot/) porte sur un seul ticket. Le protocole local remplace une installation qui exigeait le réseau. Aucun score officiel SWE-bench n’est attribué. Ces résultats restent distincts de Native 100.

**Cross-Lab.** Seul OpenAI a été mesuré. Les accès natifs inclus pour Anthropic, Google et xAI n’ont pas été confirmés. L’outil local permet d’exporter les mêmes demandes et de noter des soumissions sans contacter les fournisseurs. Leur identité est déclarative. Évaluer les soumissions externes sur une machine isolée et jetable, sans identifiants ni dépôt privé. Les conteneurs partagent le noyau de leur hôte.

## Offline replay / Vérification hors ligne

From this directory with Node 22 and Python 3.11+ / Depuis ce dossier avec Node 22 et Python 3.11+

```sh
python3 -B audit.py
python3 -B -m unittest test_crosslab
node suite/emit.mjs
node real/verify.mjs
node real/pilot/verify.mjs
node grade.mjs
node stress.mjs
node --test report.test.mjs
node report.mjs
```

These commands check recorded outputs. To execute the JavaScript again, use a disposable copy on a Docker host. The next commands download an image and replace local reports. / Ces commandes vérifient les observations enregistrées. Pour réexécuter le code, utiliser une copie jetable. Les commandes suivantes téléchargent une image et remplacent les rapports locaux.

```sh
docker pull node@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400
node grade.mjs --controls
node grade.mjs --execute
node stress.mjs --execute
```

## Cross-Lab exchange / Échange entre laboratoires

```sh
python3 -B crosslab.py > prompts.jsonl
python3 -B crosslab.py --score responses.jsonl > external.json
```

One JSON object per line. Keep batch, repeat and promptHash. Add provider (openai, anthropic, google or xai), model and answer (the raw JSON array as a string). All 30 rows required. No payment or provider request is made by this tool. / Un objet JSON par ligne. Conserver batch, repeat et promptHash. Ajouter provider, model et answer, le tableau JSON brut sous forme de chaîne. Les 30 lignes sont obligatoires. L’outil n’effectue ni paiement ni appel aux fournisseurs.

## New campaign / Nouvelle campagne

Use a fresh throwaway copy of the repository with empty reliability/runs and reliability/reports directories. Do not mix experiments. The launcher imports the shared account guard from ../native/campaign.py, requires the pinned Codex CLI version, a Unix host and an active included subscription without paid credits. Replaying a model call consumes quota. Do not run this as a scheduled job.

Utiliser une copie jetable du dépôt avec les dossiers reliability/runs et reliability/reports vides. Ne pas mélanger deux campagnes. Le lancement nécessite la version de Codex indiquée dans ../native/protocol.json, un système Unix et un abonnement compatible sans crédits payants. Toute génération consomme du quota. Ne pas planifier ces commandes.

```sh
python3 -B run.py
node grade.mjs --collect
node grade.mjs --write
node stress.mjs --execute
node report.mjs --write
```

Check for unavailable turns before generating a new report. For a fresh dataset remove inherited result files in the disposable copy only. A partial batch is not evidence of a complete study. / Vérifier les tours indisponibles avant toute publication. Retirer les anciens résultats uniquement de la copie jetable. Une série incomplète doit être signalée.

## Research reports / Rapports de recherche

[Monthly workflow](https://github.com/ramivzn06/agent-parity/actions/workflows/research-report.yml) · First day of each month, 07:17 UTC. Recheck the archive and publish a run summary and downloadable snapshot. No new inference. A failed verification stops publication. / Le premier jour du mois à 7 h 17 UTC, la routine revérifie les données archivées et publie une synthèse avec les fichiers téléchargeables. Aucun nouvel appel aux modèles. En cas d’échec, la publication s’arrête.
