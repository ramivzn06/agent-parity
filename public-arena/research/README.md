# Agent Parity Research

[Laboratoire en français](https://ramivzn06.github.io/agent-parity/research/?lang=fr) · [English lab](https://ramivzn06.github.io/agent-parity/research/?lang=en) · [Dev1000](dev1000/README.md) · [Real Repo Arena](repos/README.md) · [Hosted providers](providers/README.md)

## Français

**Dev1000** mesure la lecture de code sur 50 familles de programmes, avec 20 entrées par famille. Les deux modèles locaux reçoivent chacun les 1 000 questions publiques sans exemple de réponse. Le choix constant B donne 334 points. Les écarts de quelques points doivent être interprétés avec prudence, car les entrées d’une même famille ne sont pas indépendantes.

**Real Repo Arena** compare deux corrections historiques sur des copies de code sous licence MIT. Les tests indépendants vérifient les versions avant et après correction. Le modèle choisit entre deux lignes. Il ne parcourt pas le dépôt et ne produit pas de patch autonome.

**AGENTS.md** prépare trois formulations dans le navigateur. Les variantes conservent le texte original et ajoutent, pour deux d’entre elles, une liste de contrôle ou des critères en anglais. Le site ne transmet ni le fichier ni le rapport local. Pour mesurer l’effet, utilisez un serveur de modèle de confiance sur votre machine avec la commande ci-dessous. Elle transmet le texte entier au serveur local, qui peut le journaliser. N’utilisez pas de secrets. Le rapport peut contenir des extraits de réponses sensibles. Ne le publiez pas sans relecture.

La sélection utilise les deux premières questions de chacune des 10 familles de calibrage. En cas d’égalité, la première variante l’emporte. Le programme compare ensuite le choix retenu à l’original sur deux exercices de chacune des 40 autres familles. Si l’original gagne le calibrage, il est évalué une seule fois. La recommandation ne change qu’en cas de gain strict sans nouvelle erreur. N’ajustez pas les consignes sur ce même échantillon de validation après en avoir lu les résultats.

**API et SDK** fonctionnent en local, sans installation de dépendances. Les données publiques et les réponses sont disponibles sur le site. Les cinq connecteurs hébergés sont testés avec des réponses simulées. La simulation ne nécessite ni clé ni facturation. Une réserve déclarée par requête ne garantit pas la facture du fournisseur. Voir les [précautions](providers/README.md).

## English

**Dev1000** tests code reading across 50 program families with 20 inputs each. Both local models receive all 1,000 public questions with no worked examples. Constant B scores 334. Cases within a family are correlated, so treat small differences cautiously.

**Real Repo Arena** replays two historical changes on MIT-licensed source snapshots. Independent tests check the pre-fix and post-fix versions. The model picks one of two lines. This is not autonomous repository repair.

**AGENTS.md** previews three formulations in the browser. The original is preserved. Two variants append an English checklist or acceptance criteria. The site does not upload the input or local report. Run the measurement below with a trusted loopback server. It receives the entire file and may log it. Keep secrets out of the input and review reports for sensitive excerpts before sharing.

Selection uses the first two questions in each of 10 calibration families. Ties favor the earliest variant. The frozen winner and the original are compared on two cases in each of the 40 remaining families. If the original wins selection it runs once on the holdout. A new recommendation requires a strict gain without new failures. Avoid iterative tuning on these same validation cases.

**API and SDK** run locally without dependencies. The site hosts public data and evidence. All five hosted connectors were tested using mocked responses. Dry runs require no API key or billing. A declared per-request reserve cannot guarantee provider charges. See the [provider guide](providers/README.md).

## Offline replay / Vérification hors ligne

Node.js 20+ · Python 3.9+ with SQLite · from the repository root

```bash
cd public-arena/research
python3 dev1000/generate.py --check
node repos/verify.mjs
node verify.mjs
node --test sdk.test.mjs providers/client.test.mjs
```

[Model revisions and weight hashes](evidence/manifest.json) · [Sample instructions](evidence/sample.md) · [Public JSON](https://ramivzn06.github.io/agent-parity/research/dev1000/tasks.json)

## Local inference / Inférence locale

Use a reviewed GGUF from the manifest. Check its SHA-256 before launch. The recorded models used llama.cpp b12110-cd959bae9 on Apple Silicon with Q4_K_M weights. Generation uses seed 42, temperature 0 and a limit of 8 output tokens. Outputs may vary on other systems. Score replay checks internal consistency, not model identity.

```bash
llama-server -m MODEL.gguf --host 127.0.0.1 --port 19467 -np 8 -c 8192 --alias Qwen --reasoning off
```

In another terminal in the research directory, use fresh report filenames.

```bash
node local.mjs benchmark 19467 Qwen - benchmark.json
node local.mjs optimize 19467 Qwen evidence/sample.md report.json
```

Replace `evidence/sample.md` with a regular file up to 4,096 bytes. Check context capacity before use. The browser can display the resulting report. It never writes to the original file.

## Loopback HTTP API

```bash
node server.mjs 19469
```

```bash
curl 'http://127.0.0.1:19469/v1/tasks?domain=sql&split=test'
curl -H 'Content-Type: application/json' -d '{"answers":[{"id":"api-cache-expiry-01","raw":"A"}]}' http://127.0.0.1:19469/v1/score
curl -H 'Content-Type: application/json' -d '{"before":[{"id":"api-cache-expiry-01","raw":"A"}],"after":[{"id":"api-cache-expiry-01","raw":"B"}]}' http://127.0.0.1:19469/v1/compare
```

The service rejects browser origins, non-loopback hosts and oversized request bodies. Score reports include missing tasks. Compare requires identical task IDs. Partial samples cannot be compared to complete runs.

## JavaScript and TypeScript SDK

```js
import {readFileSync} from "node:fs";
import {datasetURL, promptFor, score} from "./sdk.mjs";
const tasks = JSON.parse(readFileSync(datasetURL, "utf8"));
console.log(promptFor(tasks[0]));
console.log(score(tasks, tasks.map(({id}) => ({id, raw: "B"}))).passed); // 334
```

Type declarations are in [sdk.d.mts](sdk.d.mts). To submit a replication, open a pull request with the dataset hash, public model revision, settings, hardware, complete final answers, and a reproduction command. Use synthetic inputs only. Scores are reviewed before inclusion. Keep provider credentials, private instructions and reasoning traces out of submissions.
