# CLI comparison / Comparaison des CLI

[Dashboard](https://ramivzn06.github.io/agent-parity/research/autonomous/agents/?lang=en) · [Tableau](https://ramivzn06.github.io/agent-parity/research/autonomous/agents/?lang=fr) · [Input / Consigne](ticket.txt) · [Reports / Preuves](reports/) · [Docker](../fleet/) · [Private / Privé](../private/)

## English

The four installed clients ran with the same local Qwen2.5-Coder 3B Q4_K_M backend. All four failed with 3 of 12 acceptance checks and 49 regressions across 63 checks. This single-task tie does not rank vendors, native models or general autonomous capability. The comparison is maintained by this project and has no external audit.

Each CLI receives the same numbered source from [clsx](../../work/) in an empty temporary directory. It submits a single condition as text. The evaluator validates it against a restricted grammar and applies it in memory. Only the pinned source with a validated expression is evaluated. The client cannot request tools through the adapter. The grading script reuses the 12 ticket checks, 16 independent regression cases and 47 historical assertions. Duration includes CLI startup and local inference, excluding server startup. No cost estimate or timing rank.

The pilot in evidence/ produced four unusable edits. After this observation we applied the same output grammar to all four clients in constrained/. Only that second round is ranked. The adapter flattens client text and instructions into chat messages, omits native tool schemas, and converts replies to each protocol. Gemini's model name is a routing label. All inference goes to the local server. Clients differ in prompts and auxiliary calls. Claude runs in bare mode. OpenCode uses explicit token limits for the constrained round. Codex and Claude warned about unfamiliar model metadata. Initial Gemini setup errors were fixed before measurement. Timing and agent identity are recorded observations, not authenticated by replay.

## Français

Les quatre CLI ont utilisé le même Qwen2.5-Coder 3B Q4_K_M local. Ils ont tous échoué avec 3 tests du ticket réussis sur 12 et 49 régressions sur 63 contrôles. Cet ex æquo sur un seul ticket ne permet de classer ni les fournisseurs, ni leurs modèles natifs, ni l’autonomie générale des agents. Le projet gère cette comparaison sans audit externe.

Chaque CLI reçoit le même code numéroté de clsx dans un dossier temporaire vide. Il soumet une seule condition sous forme de texte. Le programme contrôle la syntaxe puis applique le changement en mémoire. Seul le fichier de référence avec une expression validée est évalué. L’adaptateur ne donne accès à aucun outil. La note repose sur 12 tests du ticket, 16 contrôles indépendants et 47 assertions historiques. La durée comprend le lancement du client et l’inférence locale. Elle exclut le démarrage du serveur. Aucun coût estimé ni classement de vitesse.

Le pilote dans evidence/ a produit quatre modifications inutilisables. Nous avons ensuite imposé la même grammaire de sortie aux quatre clients. Seule cette seconde série dans constrained/ est classée. L’adaptateur traduit les messages vers un format commun et retire les outils natifs. Le nom de modèle Gemini sert au routage. Les instructions et appels auxiliaires varient selon le client. Claude fonctionne en mode minimal. OpenCode reçoit des limites explicites de jetons pour la seconde série. Codex et Claude ont signalé un modèle inconnu. Les erreurs de configuration Gemini ont été corrigées avant mesure. La relecture vérifie les scores sans authentifier la durée ni l’origine des réponses.

## Replay / Relecture

Node 20+ from this directory / Depuis ce dossier

```sh
node verify.mjs
```

## New run / Nouvel essai

Use a disposable machine without credentials, block external traffic and install the CLI versions in [results.json](results.json) on PATH. The adapter forwards only local requests, but third-party clients can have their own network behavior. Verify [model index 2](../models.json) and use llama.cpp b12110-cd959bae9. Python 3.11+. Do not supply private data.

Utiliser une machine jetable sans identifiants. Bloquer les connexions externes et installer les versions des CLI indiquées dans results.json. Les clients tiers peuvent établir leurs propres connexions. Vérifier le modèle à l’index 2. Ne transmettre aucune donnée privée.

```sh
# Terminal 1
llama-server -m 3.gguf --host 127.0.0.1 --port 19491 -np 1 -c 16384 --alias Qwen --reasoning off
# Terminal 2 · fresh copy / copie de travail
mkdir rerun
for cli in codex claude gemini opencode; do
  python3 trial.py "$cli" "rerun/$cli.json"
done
```

Use --pilot for free-form output. To rescore, replace constrained/ files in a separate copy and run node verify.mjs --write. Pour le pilote, ajouter --pilot. Pour recalculer les scores, remplacer les fichiers constrained/ dans une copie séparée et lancer node verify.mjs --write.
