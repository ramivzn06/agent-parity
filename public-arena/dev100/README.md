# Dev100 v1

[Français](https://ramivzn06.github.io/agent-parity/dev100/?lang=fr) · [English](https://ramivzn06.github.io/agent-parity/dev100/?lang=en) · [Model revisions](models.json) · [Results](results.json)

## Français

Dev100 mesure la capacité à choisir une correction JavaScript parmi trois expressions pour une fonction `fix(x,y)`. Les 100 exercices synthétiques couvrent notamment les collections, les chaînes, les montants, les dates, les états d’interface et la validation. Le fichier de tests contrôle les trois choix sur 333 cas. Une seule expression par tâche passe tous ses tests. Ce format ne mesure ni la génération autonome de correctifs, ni l’exploration d’un dépôt.

Chaque modèle reçoit trois variantes du même objectif en anglais. La variante directe demande un choix. La liste de vérification attire l’attention sur les cas limites. Le contrat explicite le rôle et la contrainte. Les dix tâches de calibrage sont distinctes des cent tâches évaluées. La meilleure variante au calibrage détermine le classement. En cas d’égalité, la priorité va à la consigne directe, puis à la liste, puis au contrat. Le tableau montre aussi les trois résultats sur cent. On ne choisit jamais la meilleure note après avoir vu les réponses d’évaluation.

- **Choix juste** signifie que la réponse commence par la bonne lettre, sans distinction de casse, suivie de la fin de réponse, d’un espace ou d’une ponctuation admise par `protocol.mjs`.
- **Format respecté** exige une seule lettre majuscule A, B ou C après retrait des espaces de bord.
- **Réussite** exige les deux conditions. Les modèles sans réponse finale pour la variante retenue restent hors classement. Les réponses vides sont conservées.
- Répondre toujours B donne 40/100, A donne 38/100 et C donne 22/100. Comparez au moins avec ce repère. Les tâches sont publiques et l’ordre des réponses est fixe. Un écart de quelques points ne suffit pas à établir une supériorité générale.

Les essais utilisent des poids Q4_K_M sur Apple Silicon, llama.cpp b12110-cd959bae9, sans appel à une API facturée. La limite de huit jetons favorise les modèles qui répondent brièvement. Elle peut empêcher un modèle de raisonnement de donner sa réponse finale. Le coût matériel et les modifications de fichiers restent inconnus dans ce protocole. Pour mesurer des modifications sur la suite de réparation, exécutez `agent-parity history --reliability run.json` sur un fichier issu de `agent-parity arena --json`.

**Contribuer.** Depuis la racine du dépôt, suivez les commandes ci-dessous avec Node.js 20+. La vérification hors ligne recalcule les scores. Elle ne prouve pas l’identité du modèle. Pour proposer un résultat, ouvrez une pull request contenant uniquement votre JSON dans `public-arena/dev100/submissions/` et indiquez la révision publique des poids, le moteur, le matériel et la commande. Retirez toute donnée privée. Le classement officiel exige une reproduction indépendante. Les modèles fermés sans empreinte publique des poids nécessitent un protocole séparé.

## English

Dev100 measures selection of a JavaScript return expression for `fix(x,y)` from three options. The 100 synthetic maintenance tasks cover collections, parsing, billing, time, UI state and validation. Across 333 fixture cases, only one expression per task passes every check. This does not test autonomous repository editing.

The generator produces three English prompts per task. Direct asks for a choice, checklist highlights boundary cases, and contract specifies a role and constraints. The highest strict score on ten separate calibration questions selects the prompt, with ties resolved in that order. The selected style determines rank. All three evaluation scores are visible to expose selection errors. There is one attempt per task per style.

- **Correct** counts a matching initial letter, case insensitive, followed by the end, whitespace or accepted punctuation as defined in `protocol.mjs`.
- **Format** requires one uppercase A, B or C after trimming. **Pass** requires both. Models with no final text on the selected evaluation are unranked. Empty responses are retained.
- Constant B scores 40/100, A 38/100 and C 22/100. Answer positions are fixed and public. Small differences are not evidence of general superiority.

The local run used Q4_K_M weights, Apple Silicon and llama.cpp b12110-cd959bae9. Eight output tokens favor concise models and can prevent reasoning models from emitting a final answer. No paid inference API was used. Hardware costs and unrelated edits are unknown in this suite. For file-editing evidence use `agent-parity history --reliability run.json` on an `arena --json` report.

### 1. Replay / Vérifier

Node.js 20+ · repository root · offline

```bash
node scripts/test-dev100.mjs
cd public-arena/dev100
node verify.mjs
```

This checks the reviewed alternatives, calibration choice, raw answers, model manifest and aggregate results. Scores are reproducible from the records. The verifier cannot authenticate which model generated a record.

### 2. Repeat one model / Refaire les mesures

Bash · llama-server on PATH · port 19427 available · one model at a time. Download sizes vary. Review the model license before downloading.

```bash
work=$(mktemp -d)
model=qwen2.5-coder-0.5b-instruct
url=$(node -p "require('./models.json').find(m=>m.name==='$model').url")
curl -fL "$url" -o "$work/$model.gguf"
node measure.mjs "$work" "$work/replay" "$model"
node verify.mjs --submission "$work/replay/$model.json"
diff -u "evidence/$model.json" "$work/replay/$model.json"
```

`measure.mjs` checks the pinned weight hash and starts a loopback server with eight slots. Settings are temperature 0, seed 42, eight tokens, reasoning disabled where supported. Output can vary across hardware and runtimes. Omitting the model name requires all ten weight files. The measurement harness never executes model output.

### 3. Contribute / Proposer un résultat

Export 330 requests per model (3 × 10 calibration and 3 × 100 evaluation). Pass only the messages and settings to your inference runner. Preserve IDs outside the prompt. Save each final answer unchanged as one JSON object per line, for example `{"id":"<original request id>","raw":"B"}`. Keep empty final answers. Abort on transport errors. Never submit API keys, private prompts, credentials, or reasoning traces.

```bash
node exchange.mjs export > requests.jsonl
# Run your own model, then replace the three metadata values.
node exchange.mjs import responses.jsonl MODEL BACKEND WEIGHT_SHA256 submission.json
node verify.mjs --submission submission.json
```

Open a pull request adding only `public-arena/dev100/submissions/MODEL.json`. Include the public weight revision, backend version, hardware and reproduction command in the description. Unverified submissions do not enter the official leaderboard. Closed services without a public weight hash need a separate protocol. Maintainers can regenerate the table from reviewed evidence with `node verify.mjs --build`.

## Run notes / Notes de mesure

Ten complete model runs include 3,300 requests, 300 for selection and 3,000 for evaluation. DeepSeek R1 Distill emitted no final text within the budget and remains unranked. DeepSeek Coder and SmolLM2 135M did emit text, but no selected-style response met the strict output contract. An incomplete Phi-3.5 Mini run was stopped under local memory pressure and is excluded from all counts.

Les dix séries complètes représentent 3 300 requêtes, dont 300 pour le calibrage et 3 000 pour l’évaluation. DeepSeek R1 Distill reste hors classement faute de réponse finale. DeepSeek Coder et SmolLM2 135M ont produit du texte sans respecter le format de la consigne retenue. La série Phi-3.5 Mini interrompue faute de mémoire est exclue de tous les totaux.
