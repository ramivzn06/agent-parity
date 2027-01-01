<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg">
    <img src="docs/brand/logo-light.svg" alt="agent-parity" width="360">
  </picture>
</p>

# agent-parity

[English](README.md) · **Français**

**Testez vos consignes pour l’IA comme vous testez votre code.**

Vous écrivez « See AGENTS.md » dans CLAUDE.md. Codex trouve les règles de l’équipe, mais Claude Code ne reconnaît aucun import. Repérez l’écart, vérifiez la correction et ajoutez un test de non-régression.

[**Ouvrir Studio**](https://ramivzn06.github.io/agent-parity/studio/?lang=fr) · [Tutoriel complet](https://ramivzn06.github.io/agent-parity/studio/tutorial.html) · [Arena publique](https://ramivzn06.github.io/agent-parity/?lang=fr) · [Protocole d’évaluation](docs/arena.md) · [Norme ouverte des politiques d’évaluation](docs/standard.md)

[**Native 100 · rapport de fiabilité et essais en dépôt réel**](https://ramivzn06.github.io/agent-parity/research/reliability/?lang=fr)

[**Étude GPT · 3 modèles, 2 tickets, 3 essais par ticket**](https://ramivzn06.github.io/agent-parity/research/native/?lang=fr)

[**Classement des CLI et évaluation privée**](https://ramivzn06.github.io/agent-parity/research/autonomous/agents/?lang=fr)

[**Autonomous Arena · Explorer les essais multifichiers et 300 tickets publics**](https://ramivzn06.github.io/agent-parity/research/autonomous/?lang=fr)

[**Voir Qwen corriger un bug de clsx, tester et soumettre son correctif**](https://ramivzn06.github.io/agent-parity/research/work/?lang=fr) · [Rejouer hors ligne](public-arena/research/work/)

[**Explorer Dev1000, les corrections historiques, les essais AGENTS.md et l’API locale**](https://ramivzn06.github.io/agent-parity/research/?lang=fr) · [SDK](public-arena/research/README.md)

[**Dev100 · Comparer les modèles sur 100 tâches JavaScript**](https://ramivzn06.github.io/agent-parity/dev100/?lang=fr) · Examinez trois consignes par modèle et vérifiez chaque réponse. [Protocole et contributions](public-arena/dev100/README.md).

[**Comparer les styles de consignes**](https://ramivzn06.github.io/agent-parity/styles.html?lang=fr) · Deux modèles locaux, trois styles et six tâches. Qwen2.5-Coder 1.5B a réussi les six tâches dès le premier essai avec la consigne directe. Vérifiez les réponses hors ligne avec `node public-arena/verify.mjs`.

[![Studio affiche l’import manquant, sa correction et les instructions visibles pour sept agents](docs/brand/studio-online-fr.png)](https://ramivzn06.github.io/agent-parity/studio/?lang=fr)

### Essayer dans le navigateur

1. Appliquez la correction proposée pour comparer les deux analyses du projet de démonstration.
2. Dans **Expériences**, choisissez deux répétitions et lancez les programmes de référence. Examinez un échec et exportez les résultats au format JSONL. Ces programmes déterministes illustrent le calcul du score. Ils n’évaluent aucun modèle commercial.
3. Pour analyser votre projet, exécutez `npx agent-parity --json --fail-on none > report.json` dans votre dépôt. Ouvrez ensuite le rapport dans Studio. Le navigateur lit le fichier localement (2 Mio maximum). Ne versionnez pas ces rapports. Les expériences utilisent toujours des tâches synthétiques.

### Studio en local · [Préversion 4.0.0-rc.5](https://github.com/ramivzn06/agent-parity/releases/tag/v4.0.0-rc.5)

Utilisez Node.js 20 ou plus récent dans un projet d’essai. Certaines commandes de la préversion peuvent manquer dans la version par défaut sur npm.

```bash
npm install --save-dev --ignore-scripts https://github.com/ramivzn06/agent-parity/releases/download/v4.0.0-rc.5/agent-parity-4.0.0-rc.5.tgz
npx agent-parity studio
```

Ouvrez l’adresse locale affichée dans le terminal. Gardez-la privée. Appuyez sur Cmd+K ou Ctrl+K pour rechercher, sur ? pour afficher les raccourcis et sur Ctrl+C dans le terminal pour arrêter le serveur. N’exécutez que des adaptateurs de confiance en ligne de commande.

- `agent-parity session` consigne les événements de démarrage et les requêtes de Claude et Codex dans des projets de test. La commande compte séparément les conflits détectés par analyse statique dans votre projet. Elle n’enregistre aucune session personnelle.
- `agent-parity arena --repeat 2` teste des corrections de calculs en JavaScript. `agent-parity history --export` écrit les résultats synthétiques au format JSONL sur la sortie standard.
- `agent-parity optimize` affiche les modèles de consignes disponibles. Utilisez [un serveur local](docs/optimize.md) pour les évaluer sur des cas réservés au test.
- `agent-parity standard --example` affiche une politique au format v1. Ces exemples expérimentaux concernent uniquement cette suite de tests.

### Analyser un projet en lecture seule

Repérez une règle invisible pour un agent, vérifiez la correction proposée et prévenez les régressions. Lancez cette commande depuis votre dépôt. Elle lit les fichiers locaux sans appeler de modèle.

```bash
npx --yes agent-parity
```

| Objectif                                | Commande                     |
| --------------------------------------- | ---------------------------- |
| Comprendre la première erreur           | `npx agent-parity --details` |
| Prévisualiser une correction            | `npx agent-parity doctor`    |
| Consulter le rapport dans le navigateur | `npx agent-parity --html`    |
| Essayer sans projet                     | `npx agent-parity --demo`    |

Pour comparer deux agents côte à côte, indiquez leurs noms.

```bash
npx --yes agent-parity compare claude codex
```

```text
Claude Code skips AGENTS.md because CLAUDE.md is present.
To share the rules, review CLAUDE.md and import @AGENTS.md.

Instructions
  Claude Code only: CLAUDE.md
  Codex only: AGENTS.md
```

Cet exemple reprend la sortie en anglais de `npx --yes agent-parity --demo`. La commande fonctionne dans tout dossier et lit un exemple fourni avec l’outil sans modifier vos fichiers.

Node.js 20 ou plus récent · Aucune dépendance d’exécution · Aucune clé API · Aucun appel à un modèle

[![CI](https://github.com/ramivzn06/agent-parity/actions/workflows/ci.yml/badge.svg)](https://github.com/ramivzn06/agent-parity/actions/workflows/ci.yml)
[![Licence MIT](https://img.shields.io/github/license/ramivzn06/agent-parity)](https://github.com/ramivzn06/agent-parity/blob/main/LICENSE)
[![Version npm](https://img.shields.io/npm/v/agent-parity)](https://www.npmjs.com/package/agent-parity)
[![Téléchargements npm](https://img.shields.io/npm/dm/agent-parity)](https://www.npmjs.com/package/agent-parity)

## Observer un client et mesurer son comportement

Lancez `agent-parity observe claude` pour observer le démarrage ou `agent-parity probe codex` pour examiner une requête locale. Les deux commandes utilisent des projets temporaires. Pour comparer des réponses réelles par paires, exécutez `agent-parity bench --local NAME=PORT --json` avec votre serveur de modèles local. [Consulter le protocole et les adaptateurs](docs/evaluation.md).

### Repérer une régression dans Arena malgré un score global stable

Dans un nouveau clone du dépôt, lancez deux fois les programmes de référence déterministes. La comparaison doit renvoyer le code `0`. Retirez le dernier `--json` pour lire le résumé dans le terminal.

```bash
npm ci
npm run build
node dist/cli.js arena --json > base.json
node dist/cli.js arena --json > candidate.json
node dist/cli.js history --compare base.json candidate.json --json
node dist/cli.js history --reliability candidate.json --json
```

Pour évaluer une modification, créez `base.json` avant le changement et `candidate.json` après. Utilisez uniquement des adaptateurs de confiance. Chaque fichier doit contenir le résultat d’une seule exécution de `arena --json`. Pour chaque agent et chaque tâche, la commande compte les essais réussis qui respectent les règles configurées.

- `0` — Aucune régression observée.
- `1` — Au moins un agent a réussi moins d’essais sur une tâche, même si un progrès ailleurs compense cette baisse.
- `2` — Fichier invalide ou résultats incompatibles. Vérifiez la suite de tests, les agents, les consignes, la norme et le nombre de répétitions.

La commande signale les baisses observées sans évaluer leur signification statistique.

## Tester les instructions des agents comme du code

Claude Code et Codex trouveront-ils tous les deux AGENTS.md en modifiant la page de connexion ? Choisissez un fichier existant et lancez la commande à la racine du projet.

```bash
agent-parity verify --init src/auth/login.ts
```

La commande crée `agent-parity.tests.json` une seule fois et lance aussitôt les contrôles. En cas d’échec, lancez `agent-parity doctor` pour examiner les corrections proposées. Après correction, relancez `agent-parity verify`. Versionnez le fichier de tests pour pouvoir répéter ces contrôles à chaque pull request.

Pour limiter une règle Cursor au code de l’application, adaptez la suite sur ce modèle.

```json
{
  "tests": [
    { "file": "src/auth/login.ts", "agents": ["claude", "codex"], "require": ["AGENTS.md"] },
    { "file": "src/auth/login.ts", "agents": ["cursor"], "require": [".cursor/rules/auth.mdc"] },
    { "file": "docs/intro.md", "agents": ["cursor"], "forbid": [".cursor/rules/auth.mdc"] }
  ]
}
```

Choisissez des fichiers existants et indiquez les chemins exacts des instructions ou des règles depuis la racine du projet. Pour changer les valeurs par défaut, utilisez `--init src/app.ts --agents cursor --require .cursor/rules/auth.mdc`. La commande `verify --json` affiche tous les résultats. Le code de sortie 0 indique une réussite complète. Le code 1 signale une visibilité absente, interdite ou incertaine. Le code 2 indique une entrée invalide ou une erreur d’exécution. Si une source interdite est introuvable, le résultat reste incertain pour éviter de masquer une faute de frappe. Ces contrôles estiment les fichiers sélectionnés à partir du dépôt. Ils ne prouvent pas qu’un agent a suivi une règle pendant une session.

## Suivre un fichier du diagnostic à la correction

Une fois l’outil installé, lancez ces commandes à la racine du projet. Remplacez le chemin de l’exemple par celui de votre fichier.

```bash
agent-parity trace src/auth/login.ts --explain
agent-parity doctor
agent-parity doctor --write
agent-parity --html=review.html --base HEAD --fail-on none
```

`trace` indique les sources probables d’un fichier enregistré. Un point d’interrogation indique que le résultat dépend du client ou de la portée de la règle. `doctor` affiche les modifications, demande votre accord avant de les appliquer et vérifie le résultat. Les conflits restent indicatifs. Ouvrez `review.html` localement pour filtrer les résultats par agent et examiner les changements depuis `HEAD`. Hors de Git, omettez `--base HEAD`. Vérifiez les chemins et les signalements du rapport avant de le partager.

- Prévisualisez la restauration avec `agent-parity undo --dry-run` puis lancez `agent-parity undo`. L’outil restaure la dernière sauvegarde de `doctor` pour ce chemin et refuse d’écraser des modifications ultérieures. Les sauvegardes dans `~/.agent-parity/undo` peuvent contenir du texte privé. Seul `doctor` crée ces sauvegardes.
- `agent-parity context` estime le nombre de jetons en divisant par quatre le nombre d’octets UTF-8 et signale les passages répétés. Le calcul exclut les règles conditionnelles et l’historique des conversations.
- `agent-parity diff origin/main HEAD --fail-on warn` compare deux commits. Omettez `HEAD` pour comparer la version de travail. Consultez le [guide d’intégration continue](docs/github-action.md).
- [Examinez un fichier enregistré dans VS Code](https://github.com/ramivzn06/agent-parity/tree/main/vscode) pour visualiser les corrections avant de les appliquer.

## Démarrage rapide

Depuis la racine du dépôt, analysez tous les outils pris en charge ou comparez deux agents dans un sous-projet.

```bash
npx agent-parity
npx agent-parity compare cursor codex packages/api
npx agent-parity --fix --dry-run
```

L’aperçu montre les changements exacts avant l’exécution de `--fix`. Vérifiez la cible de chaque import. Pour une installation locale, lancez `npm i -D agent-parity`.

L’analyse estime la visibilité des fichiers à partir de la configuration du projet. Elle ne permet pas de savoir si un modèle a respecté une règle. La comparaison regroupe les instructions selon le fichier cible, distingue les règles conditionnelles et compare les compétences (skills) et les serveurs MCP par nom. Utilisez `--json` pour consulter les traces de chargement. Une comparaison réussie renvoie 0 même si les agents diffèrent. Pour imposer un seuil en intégration continue, utilisez l’analyse par défaut.

| Question                                                      | Commande après installation                 |
| ------------------------------------------------------------- | ------------------------------------------- |
| Claude lit-il ce fichier ?                                    | `agent-parity why AGENTS.md --agent claude` |
| Quelles instructions s’appliquent à ce sous-projet ?          | `agent-parity explain packages/api`         |
| Que modifierait l’outil ?                                     | `agent-parity --fix --dry-run`              |
| L’intégration continue doit-elle bloquer cette modification ? | `agent-parity --fail-on error --json`       |

### Détecter des consignes contradictoires

Deux agents peuvent recevoir des consignes opposées pour un même outil. Repérez les deux lignes avant de choisir laquelle conserver.

```bash
npx agent-parity --conflicts
```

Si AGENTS.md indique « Always use pnpm. » et CLAUDE.md « Never use pnpm. », [CON01](docs/checks/CON01.md) signale les deux lignes. CON02 à CON07 couvrent les versions des environnements d’exécution, les commandes de test, les outils de formatage, les branches, les modifications de fichiers et la validation avant commit. Ajoutez `--semantic` pour reconnaître certaines reformulations en français et en anglais. Ce mode expérimental repose sur des motifs locaux et peut manquer ou mal interpréter le contexte. Il ne modifie ni le score ni le code de sortie. Vérifiez la portée de chaque instruction avant de modifier les fichiers.

`explain packages/api --agents copilot` distingue les serveurs de Copilot CLI de l’inventaire du projet et précise la configuration à l’origine de chaque nom. Cette vue en lecture seule ne modifie aucune destination de synchronisation.

Avant d’utiliser `sync --mcp --from claude --write`, examinez l’aperçu sans `--write`. Les fichiers JSON avec commentaires ou virgules finales nécessitent une fusion manuelle. Si une écriture échoue, les modifications déjà effectuées dans les autres fichiers restent en place. Voir [initialisation et synchronisation](docs/init.md).

## Exemple de résultat

Quand un import manque, le terminal indique la prochaine action avant le tableau des agents.

```text
agent-parity · example @ 6f6d21311
Action needed  ·  Score 80/100
1 error · 0 warnings · 0 info

Review first
ERROR INS02  CLAUDE.md
  Claude Code
  CLAUDE.md points at AGENTS.md in prose. Claude Code does not load AGENTS.md from a plain
  reference; use @AGENTS.md or a symlink.
  fix: add @AGENTS.md to CLAUDE.md

Next step in this project
  agent-parity doctor   (preview only)

Project sources · static estimate
Agent           Instructions            Skills  MCP
Claude Code     ✓ CLAUDE.md             –       –
Codex           ✓ AGENTS.md             –       –
Cursor          ✓ AGENTS.md             –       –
GitHub Copilot  ✓ AGENTS.md             –       –
Gemini CLI      ✗ none                  –       –
OpenCode        ✓ AGENTS.md             –       –
Windsurf        ✓ AGENTS.md, CLAUDE.md  –       –

– = none detected
Add --details for evidence and documentation.
```

Le score tient compte des problèmes signalés. Il ne permet pas de certifier ce qu’un modèle a reçu. Utilisez `--details` pour examiner les éléments du diagnostic ou `--json` pour les intégrations. [Téléchargez l’extension VS Code](https://github.com/ramivzn06/agent-parity/releases/latest) pour examiner un fichier enregistré dans l’éditeur.

## Agents pris en charge

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/agent-logos/row-dark.svg">
    <img src="docs/brand/agent-logos/row-light.svg" alt="Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, Windsurf" width="700">
  </picture>
</p>

L’analyse exclut la configuration du dossier personnel. [La documentation des agents](docs/agents.md) décrit les règles de chargement et renvoie aux sources officielles. La dernière vérification indiquée dans cette version date du 24 décembre 2026.

| Agent          | Instructions                                                                                                                                                                                                                                 | Compétences                                                                                                                       | Serveurs MCP du projet                                                 |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Claude Code    | `CLAUDE.md` ou `.claude/CLAUDE.md`. `CLAUDE.local.md` compte également. Par défaut, `AGENTS.md` et `.claude/AGENTS.md` ne sont chargés qu’en l’absence de fichier Claude dans le dossier courant ou ses parents. Règles dans `.claude/rules` | `.claude/skills`                                                                                                                  | `.mcp.json`                                                            |
| Codex          | `AGENTS.override.md` puis `AGENTS.md`, de la racine Git au dossier courant. Les fichiers vides sont ignorés. Limite par défaut de 32 Kio                                                                                                     | `.agents/skills`, y compris les dossiers de regroupement                                                                          | `[mcp_servers]` dans `.codex/config.toml`                              |
| Cursor         | `AGENTS.md` et règles de projet dans `.cursor/rules/*.mdc`. La fenêtre Agents ignore les fichiers `.md` de ce dossier. Ancien format `.cursorrules`                                                                                          | `.agents/skills`, `.cursor/skills`, `.claude/skills`, `.codex/skills`                                                             | `.cursor/mcp.json`                                                     |
| GitHub Copilot | `.github/copilot-instructions.md`, `.github/instructions/**/*.instructions.md` avec `applyTo`, `AGENTS.md` et, dans les interfaces d’agent, `CLAUDE.md` ou `GEMINI.md` à la racine                                                           | `.github/skills`, `.claude/skills`, `.agents/skills`                                                                              | Pour Copilot CLI, `.mcp.json` et `.github/mcp.json`                    |
| Gemini CLI     | `GEMINI.md` par défaut. `AGENTS.md` seulement si `context.fileName` le mentionne                                                                                                                                                             | `.gemini/skills` ou `.agents/skills`                                                                                              | `mcpServers` dans `.gemini/settings.json`                              |
| OpenCode       | `AGENTS.md` ou, en son absence dans le dossier, `CLAUDE.md`                                                                                                                                                                                  | `.opencode/skills`, `.claude/skills`, `.agents/skills`                                                                            | `opencode.json` ou `opencode.jsonc`                                    |
| Windsurf       | `AGENTS.md`, `AGENTS.local.md`, `AGENT.md`, `CLAUDE.md`, `.windsurfrules`, `.devin/rules` et ancien dossier `.windsurf/rules`. Les configurations Cursor et Claude sont importées par défaut                                                 | `.devin/skills`, `.windsurf/skills`, `.agents/skills`, ainsi que `.claude/skills`, `.github/skills` et `.codex/skills` par défaut | `.devin/mcp_config.json` et ancien fichier `.windsurf/mcp_config.json` |

## Contrôles

[La liste des contrôles](docs/checks.md) renvoie à une fiche par contrôle, avec l’explication et la correction.

| Code  | Signification                                                                              | Gravité |
| ----- | ------------------------------------------------------------------------------------------ | ------- |
| CON01 | Consignes contradictoires sur le gestionnaire de paquets avec `--conflicts` (expérimental) | info    |
| INS01 | `CLAUDE.md` et `AGENTS.md` divergent sans lien symbolique ni import `@AGENTS.md`           | error   |
| INS02 | Un fichier d’instructions Claude cite `AGENTS.md` en toutes lettres sans l’importer        | error   |
| INS03 | Fichiers d’instructions identiques ou presque, sans lien entre eux                         | warn    |
| INS04 | Un `CLAUDE.md` parent masque un `AGENTS.md` dans un sous-dossier                           | warn    |
| INS05 | Un `CLAUDE.md` dans un sous-dossier n’a pas de `AGENTS.md` à ses côtés                     | warn    |
| INS06 | Import `@` ou lien symbolique cassé, ou fichier d’instructions illisible                   | error   |
| INS07 | La chaîne de fichiers `AGENTS.md` dépasse la limite de Codex, fixée par défaut à 32 Kio    | warn    |
| INS08 | `CLAUDE.md` à la racine sans `AGENTS.md`                                                   | warn    |
| INS09 | `GEMINI.md` à la racine sans `AGENTS.md`                                                   | warn    |
| INS10 | `.github/copilot-instructions.md` est le seul fichier d’instructions à la racine           | warn    |
| INS11 | Une instruction renvoie à un chemin ou à un script de paquet introuvable                   | warn    |
| INS12 | Les instructions chargées dépassent le budget de jetons                                    | warn    |
| SKL01 | Claude Code ne peut pas charger une compétence de `.agents/skills` sous ce nom             | error   |
| SKL02 | Claude Code reconnaît ce nom de compétence, mais Codex l’ignore                            | warn    |
| SKL03 | Compétences dans un dossier inhabituel et absentes des instructions                        | warn    |
| SKL04 | Même nom de compétence avec un contenu différent dans `SKILL.md`                           | info    |
| SKL05 | Compétences dans un dossier propre à un outil que certains agents ne parcourent pas        | warn    |
| MCP01 | Noms de serveurs différents entre plusieurs configurations MCP                             | warn    |
| MCP02 | Commande ou URL différente pour un même nom de serveur MCP                                 | warn    |
| MCP03 | Secret inscrit en clair dans une configuration MCP                                         | error   |
| MCP04 | Interpolation non documentée par le client dans une configuration MCP                      | warn    |
| IGN01 | Un agent exclut des fichiers et un autre n’a aucune règle d’exclusion                      | warn    |
| IGN02 | Un autre agent ne dispose pas d’un motif d’exclusion pour des fichiers sensibles           | warn    |
| LOC01 | Fichiers locaux versionnés (`CLAUDE.local.md`, `settings.local.json`)                      | warn    |
| RUL01 | Ancien format `.cursorrules`                                                               | warn    |
| RUL02 | Fichiers `.md` dans `.cursor/rules`                                                        | warn    |
| RUL03 | Règles Cursor toujours actives sans `AGENTS.md`                                            | warn    |
| COP01 | Instructions Copilot par chemin sans `applyTo`                                             | warn    |
| COP02 | Instructions par chemin que seul Copilot charge                                            | info    |
| WIN01 | Fichiers de règles Windsurf ou Devin                                                       | warn    |
| CLR01 | Règles toujours actives dans `.claude/rules`                                               | info    |
| SKL06 | Champ `name` absent ou invalide dans une compétence                                        | warn    |
| SKL07 | Champ `description` absent ou de plus de 1 024 caractères                                  | warn    |
| SKL08 | Champ `name` différent du nom du dossier de la compétence                                  | warn    |
| SKL09 | Champ de métadonnées hors spécification Agent Skills                                       | info    |
| EXT01 | Un seul agent charge un fichier de commande, de sous-agent, de hook ou de prompt           | info    |

Une décision explicite de conserver des différences entre agents (`agent-specific`, `preserve … difference`) évite un signalement pour cet écart. Les liens symboliques, les imports `@AGENTS.md` et les mentions explicites de chemins permettent de relier les fichiers.

## Utilisation en équipe

- `agent-parity why CLAUDE.md --agent claude` indique si l’agent charge le fichier et précise la règle, sa source officielle et la correction.
- Chaque code de diagnostic possède une fiche de référence dans `docs/rules/`. Les rapports JSON et SARIF incluent `helpUri`.
- Un fichier de référence permet de faire échouer l’intégration continue uniquement pour les nouveaux signalements. `--changed` limite le rapport aux fichiers modifiés depuis une référence Git.
- La commande par défaut fonctionne en lecture seule, sans dépendance d’exécution, et accepte les chemins Windows et POSIX.
- L’API `import { check, explain } from "agent-parity"` donne accès au même rapport que la ligne de commande.

## Quel problème résout Agent Parity ?

Un dépôt peut sembler cohérent à la personne qui a rédigé `AGENTS.md` alors qu’un agent de l’équipe ne trouve ni les instructions ni certaines compétences. Agent Parity identifie les fichiers accessibles à chaque agent. La validité des consignes reste à vérifier par l’équipe.

| Méthode                                          | Ce qu’elle permet de savoir                                                                | Ce qui reste à vérifier                                                                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Lire `AGENTS.md`                                 | Le contenu du fichier partagé                                                              | Le chargement du fichier, des fichiers imbriqués, des compétences et des serveurs MCP par Claude Code, Gemini CLI ou Codex |
| Utiliser un générateur comme Ruler               | Comment décliner une configuration pour plusieurs agents                                   | La cohérence d’un dépôt qui n’a jamais utilisé ce générateur                                                               |
| Utiliser un outil de validation des instructions | Si le fichier de contexte est bien formé ou reste cohérent avec le code                    | Les instructions, compétences, règles et serveurs MCP accessibles à chaque agent                                           |
| Utiliser Agent Parity                            | Les instructions, compétences, règles et serveurs MCP accessibles à chacun des sept agents | La justesse des consignes et la conformité du code à ces consignes                                                         |

## Autoévaluation

Le 24 décembre 2026, l’auteur d’Agent Parity a exécuté la version 1.0.0 sur 60 dépôts publics contenant une configuration d’agent. L’auteur a lui-même examiné les résultats, sans audit indépendant.

- Sur 60 dépôts, 44 présentaient au moins un signalement et 16 n’en présentaient aucun.
- Les 112 signalements comprenaient 16 erreurs, 92 avertissements et 4 informations.
- Après examen, l’auteur a retenu les 112 signalements comme valides et n’a identifié aucun faux positif.
- Chaque analyse a duré moins d’une seconde. La médiane était de 132 ms. Le dépôt oven-sh/bun a demandé le plus de temps, avec 879 ms.

Consultez [la liste des dépôts et les notes de validation](docs/validation.md).

## GitHub Action

L’action se trouve dans [ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity). Le [guide GitHub Actions](docs/github-action.md) détaille son utilisation, l’envoi de rapports SARIF et les autorisations nécessaires.

```yaml
name: agent-parity
on:
  pull_request:
permissions:
  contents: read
jobs:
  parity:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ramivzn06/agent-parity@v2
        with:
          fail-on: error
```

`@v2` suit la dernière version de la série v2. Pour reproduire exactement une exécution, indiquez le SHA complet du commit de la version choisie.

## Avant chaque commit

Automatisez le contrôle avec [pre-commit](https://pre-commit.com/), Lefthook ou Husky. Consultez le [guide de configuration](docs/pre-commit.md).

```yaml
repos:
  - repo: https://github.com/ramivzn06/agent-parity
    rev: v2.1.1
    hooks:
      - id: agent-parity
```

## Ligne de commande

```
agent-parity [path]
agent-parity --demo
agent-parity compare <left> <right> [directory] [--json]
agent-parity explain <dir>
agent-parity init [path] [--write]
agent-parity sync [path] [--write] [--mcp --from <agent>]
agent-parity mcp [path]
agent-parity why <path> [--agent <id>]
agent-parity rules [CODE]
```

| Option                                                          | Fonction                                                                                                              |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `--conflicts`                                                   | Contrôles expérimentaux et indicatifs CON01 à CON07                                                                   |
| `--json`                                                        | Rapport lisible par machine avec explication et URL de documentation                                                  |
| `--sarif`                                                       | Rapport SARIF 2.1.0 pour l’analyse de code GitHub                                                                     |
| `--badge`                                                       | Extrait Markdown pour afficher le score sous forme de badge                                                           |
| `--matrix`                                                      | Équivalent à `explain .`                                                                                              |
| `init` / `sync`                                                 | Prépare un fichier de référence `AGENTS.md`. Simulation sauf avec `--write`                                           |
| `sync --mcp --from <agent>`                                     | Ajoute les serveurs MCP manquants à partir d’un client. Vérifiez la commande, les arguments et l’URL avant l’écriture |
| `mcp`                                                           | Serveur MCP en lecture seule sur les flux standard. Voir [le guide du serveur MCP](docs/mcp-server.md)                |
| `--fix --dry-run`                                               | Affiche les modifications jugées sûres                                                                                |
| `--fix`                                                         | Applique les liens et imports sûrs après confirmation (`--yes` évite la demande)                                      |
| `--agents claude,codex,cursor,copilot,gemini,opencode,windsurf` | Limite la matrice et les signalements aux agents choisis                                                              |
| `--fail-on error\|warn\|none`                                   | Seuil d’échec. Valeur par défaut `error`                                                                              |
| `--ignore <glob>`                                               | Exclut les signalements pour les fichiers correspondant au motif. Option répétable                                    |
| `--changed [ref]`                                               | Conserve les signalements des fichiers modifiés depuis une référence Git                                              |
| `--update-baseline`                                             | Crée `.agent-parity-baseline.json` pour masquer ces signalements aux exécutions suivantes                             |
| `--github` / `--junit` / `--markdown`                           | Formats de rapport supplémentaires                                                                                    |
| `--no-color`                                                    | Désactive la couleur, également désactivée si la sortie standard n’est pas un terminal ou si `NO_COLOR` est définie   |

CON01 ne modifie pas le score. Le calcul part de 100 et retire 20 points par erreur, 5 par avertissement (40 points au maximum pour cette catégorie) et 1 par information (5 points au maximum). Le rapport `--json` contient `schemaVersion`, `version`, `root`, `label`, `summary`, `helpUri` et le chemin de correction de chaque signalement. Le schéma se trouve dans `schema/report.schema.json`.

Définissez `agents`, `failOn`, `ignore`, `severity` et `instructionTokenBudget` dans `agent-parity.config.json` ou sous la clé `agent-parity` de `package.json`. Un commentaire `agent-parity-disable INS02` désactive ce code dans le fichier concerné.

Un fichier `agent-parity.config.json` invalide ou une valeur inconnue pour `--agents` entraîne un code de sortie 2.

## Questions fréquentes

**La commande par défaut modifie-t-elle mon dépôt ?**
Non. Les commandes qui écrivent dans le dépôt comprennent notamment `--update-baseline`, `--fix-mcp --yes`, `--fix`, `init --write` et `sync --write`.

**Pourquoi Gemini CLI ne trouve-t-il aucune instruction alors que mon dépôt contient `AGENTS.md` ?**
Gemini CLI lit `GEMINI.md` sauf si `context.fileName` indique un autre nom. Consultez la [fiche Gemini CLI](docs/agents/gemini-cli.md).

**Pourquoi Claude Code ignore-t-il `AGENTS.md` en présence de `CLAUDE.md` ?**
Par défaut, Claude Code ne lit `AGENTS.md` que si le dossier courant et ses parents ne contiennent ni `CLAUDE.md`, ni `.claude/CLAUDE.md`, ni `CLAUDE.local.md`. Ajoutez un import `@AGENTS.md` pour inclure le fichier. Voir [INS02](docs/checks/INS02.md).

**Puis-je conserver volontairement des fichiers différents pour chaque agent ?**
Oui. Une indication explicite comme `agent-specific` permet de conserver cette différence.

**Puis-je utiliser `npx agent-parity` ?**
Oui. Le paquet `agent-parity` est disponible sur npm. `npx agent-parity` peut le mettre en cache sans l’ajouter aux dépendances du projet.

**Où signaler un faux positif ?**
Ouvrez un ticket de type « false positive ». Indiquez le code du signalement, le fichier concerné et la règle de chargement qui explique l’erreur.

## Développement

```bash
npm test
npm run lint
npm run format:check
npm run test:coverage
```

Voir [le guide de contribution](CONTRIBUTING.md) et [les premières tâches proposées](docs/good-first-issues.md).

## Licence

MIT
