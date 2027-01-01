# Native GPT pilot / Étude pilote GPT

[English](https://ramivzn06.github.io/agent-parity/research/native/?lang=en) · [Français](https://ramivzn06.github.io/agent-parity/research/native/?lang=fr) · [Protocol](protocol.json) · [Evidence / Preuves](reports/) · [Results / Résultats](results.json)

| Codex model ID | clsx | ms | Median turn / Médiane par tour |
| --- | --- | --- | --- |
| gpt-6.3-astra | 3/3 | 3/3 | 3.284 s |
| gpt-6.2-astra | 3/3 | 3/3 | 3.071 s |
| gpt-6.2-sol | 3/3 | 3/3 | 2.678 s |

## English

All 18 submissions passed. These two narrow tickets cannot distinguish the models. The six runs per model repeat two tasks, so they are not six independent examples of software engineering. No overall winner or speed claim. Public fixes may have been seen during training. Backend caching and shared service conditions may affect repetitions.

We froze prompts, protocol and the duration parser grader in commit 08678ba before inference. This is a local commit, not external preregistration. The clsx validator and checks predate the study. Its answer parser restores the original indentation. Each fresh ephemeral Codex thread used the OpenAI provider, medium reasoning, one answer, no agent tools and the same supplied source for each task. Only the server-reported model ID is available, not an immutable weights identifier. The adapter records turn time through completion after startup and reported token totals including context. There is no independent attestation of model identity, tokens or timing.

- [clsx prompt](clsx.txt) · change one conditional line. All 12 ticket cases, 16 regression checks and 47 historical assertions must pass. [Source](../work/).
- [ms prompt](ms.txt) · replace the numeric prefix of one expression. All three target cases and five preservation checks must pass. [Source revisions](../repos/sources.json).

Invalid responses fail. Missing responses are separate. Patches were also applied with git apply to fresh source copies. These are constrained code edits. No repository navigation, test selection or autonomous delivery was measured. The previous Qwen trials used a different protocol and are excluded.

Additional charges €0. The existing ChatGPT Pro quota was used. No API billing, no credit purchase. The runner checks the account, credit balance and quota before each turn and stops if paid credits are present. This guard is not a provider-side spending limit. Included access for other providers was not established.

## Français

Les 18 réponses passent les tests. Les trois modèles sont à égalité. Les six essais par modèle répètent deux tâches. Ils ne permettent ni de généraliser à d’autres dépôts ni de conclure qu’un modèle est plus rapide. Les correctifs publics peuvent figurer dans les données d’entraînement. Le cache et les conditions du service peuvent influencer les répétitions.

Le commit local 08678ba fixe les consignes, le protocole et le validateur de ms avant les appels. Il ne constitue pas un préenregistrement indépendant. Les tests de clsx existaient déjà. Le lecteur de réponses rétablit l’indentation d’origine. Chaque essai utilise une session Codex éphémère, le fournisseur OpenAI, un effort de raisonnement moyen et une seule réponse sans outil. Chaque modèle reçoit le même code pour un ticket donné. Le serveur indique le nom du modèle, sans identifier une version immuable des poids. La durée couvre le tour après démarrage. Les jetons incluent le contexte. Ces mesures ne sont pas certifiées par un tiers.

Pour clsx, une condition doit changer et réussir les 12 tests du ticket, les 16 contrôles de non-régression et les 47 assertions historiques. Pour ms, le préfixe numérique doit réussir trois tests ciblés et cinq contrôles de compatibilité. Les réponses invalides échouent. Les absences sont comptées séparément. Chaque patch a aussi été appliqué sur une copie neuve avec git apply. Ces tâches ne mesurent ni la navigation dans le dépôt ni la livraison autonome. Les essais Qwen antérieurs suivent un autre protocole.

Frais supplémentaires de 0 €. La campagne utilise le quota de l’abonnement ChatGPT Pro existant. Aucun achat ni facturation API. Le programme contrôle le compte, les crédits et le quota avant chaque tour. Il s’arrête en présence de crédits payants. Ce contrôle local ne fixe aucun plafond chez le fournisseur. Les autres fournisseurs sont exclus faute d’accès inclus confirmé.

## Reproduction

From this directory, offline / Depuis ce dossier, hors ligne

```sh
node verify.mjs
node --test ms.test.mjs
python3 -B -m unittest test_budget
```

For a new study, use a separate copy on a Unix host with the CLI version in protocol.json, an included subscription without paid credits and an empty reports directory. Run python3 campaign.py then node verify.mjs --write. Replaying a saved response verifies its grade. Live outputs can vary.

Pour une nouvelle campagne, utiliser une copie séparée sous Unix, la version de Codex indiquée dans protocol.json, un abonnement compatible sans crédits payants et un dossier reports vide. Exécuter python3 campaign.py puis node verify.mjs --write. La relecture vérifie la note. Les réponses peuvent varier lors d’une nouvelle exécution.
