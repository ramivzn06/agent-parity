# Agent Parity · Native 100

Recalculation of the archived pilot. No new model calls.  /  Nouveau calcul sur les données archivées, sans appel aux modèles.

Results SHA-256  ·  896a1f10ff971c86cae16fe4526f1900726738e14d8cc4438159556b5dd899c7

| Model / Modèle | Level / Niveau | Coverage / Couverture | Pass / Réussite | Regression / Régression | Stable | 3/3 |
|---|---|---|---|---|---|---|
| gpt-6.3-astra | All / Tous | 300/300 | 300/300 | 0/300 | 100/100 | 100/100 |
| gpt-6.3-astra | 1 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.3-astra | 2 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.3-astra | 3 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.3-astra | 4 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.3-astra | 5 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.2-astra | All / Tous | 300/300 | 300/300 | 0/300 | 100/100 | 100/100 |
| gpt-6.2-astra | 1 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.2-astra | 2 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.2-astra | 3 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.2-astra | 4 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.2-astra | 5 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.2-sol | All / Tous | 300/300 | 299/300 | 1/300 | 99/100 | 99/100 |
| gpt-6.2-sol | 1 | 60/60 | 59/60 | 1/60 | 19/20 | 19/20 |
| gpt-6.2-sol | 2 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.2-sol | 3 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.2-sol | 4 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |
| gpt-6.2-sol | 5 | 60/60 | 60/60 | 0/60 | 20/20 | 20/20 |

A stable verdict includes repeated failures. Only valid submissions enter the regression denominator. Ten producer rules and ten consumer rules recur. The rows are not independent samples.

Un verdict stable inclut trois échecs. Seules les réponses exploitables entrent dans le taux de régression. Les dix règles de chaque étape sont réutilisées. Les observations sont liées.

[Evidence / Preuves](https://github.com/ramivzn06/agent-parity/tree/main/public-arena/research/reliability)

## Paired observations / Comparaisons par paire

Same ticket and repetition, both observed. No independence assumption. / Même ticket et même répétition, avec deux résultats disponibles. Aucune hypothèse d’indépendance.

| A | B | A only / A seul | B only / B seul | Both pass / Deux réussites | Both fail / Deux échecs |
|---|---|---|---|---|---|
| gpt-6.3-astra | gpt-6.2-astra | 0 | 0 | 300 | 0 |
| gpt-6.3-astra | gpt-6.2-sol | 1 | 0 | 299 | 0 |
| gpt-6.2-astra | gpt-6.2-sol | 1 | 0 | 299 | 0 |

## Autonomous 100 · pytest #8952

| Model / Modèle | Offline historical test / Test historique local | Ticket example / Exemple du ticket | Runs with regressions / Essais avec régression |
|---|---|---|---|
| gpt-6.3-astra | 3/3 | 3/3 | 0/3 |
| gpt-6.2-astra | 2/3 | 3/3 | 0/3 |
| gpt-6.2-sol | 0/3 | 3/3 | 0/3 |

The historical test requires assert_outcomes(warnings=…). The post hoc example checks assert_warnings(count=1) and rejection of an incorrect count. One ticket, 52 regression checks, modified offline installation. No official SWE-bench score.

Le test historique exige assert_outcomes(warnings=…). Le contrôle ajouté ensuite vérifie assert_warnings(count=1) et le refus d’un décompte incorrect. Un seul ticket, 52 contrôles de non-régression et une installation adaptée au mode hors ligne. Aucun score officiel SWE-bench.
