# Dev1000 · Hosted APIs / API hébergées

Node.js 20+ · No dependencies / Sans dépendances

| Provider / Fournisseur | CLI         | Environment / Environnement | Reference / Référence                                                                                                  |
| ---------------------- | ----------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| OpenAI                 | `openai`    | `OPENAI_API_KEY`            | [Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) |
| Anthropic              | `anthropic` | `ANTHROPIC_API_KEY`         | [Messages](https://platform.claude.com/docs/en/api/messages/create)                                                    |
| Google                 | `google`    | `GEMINI_API_KEY`            | [GenerateContent](https://ai.google.dev/api/generate-content)                                                          |
| xAI                    | `xai`       | `XAI_API_KEY`               | [Grok Chat Completions](https://docs.grok.com/developers/rest-api-reference/inference/chat-completions)                |
| DeepSeek               | `deepseek`  | `DEEPSEEK_API_KEY`          | [Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion/)                                          |

## Français

Depuis la racine du dépôt, remplacez `MODEL_ID` par l’identifiant exact du modèle autorisé sur votre compte. Le fournisseur et le modèle sont obligatoires. Commencez par cette simulation sans réseau. Les montants servent uniquement à illustrer le calcul.

```bash
node public-arena/research/providers/run.mjs --provider openai --model MODEL_ID --limit 5 --budget-usd 0.10 --reserve-usd 0.02
```

Le plan réserve 5 × 0,02 USD. Avant de lancer des requêtes payantes, fixez votre plafond côté fournisseur et vérifiez ses tarifs. Remplacez les deux montants. La réserve par requête doit couvrir le coût maximal prévu, y compris les entrées, la génération et les frais annexes. Le programme refuse de démarrer si le nombre de requêtes multiplié par cette réserve dépasse votre budget. Ce garde-fou dépend de vos estimations et ne plafonne pas la facture réelle. Chaque lancement dispose de son propre budget.

Pour lancer la mesure avec votre accord de dépense, configurez la clé via votre gestionnaire de secrets, ajoutez `--live` et redirigez la sortie vers un fichier neuf. Le programme traite les premières questions du jeu public dans leur ordre d’origine, de 1 à 1 000 requêtes. Un petit échantillon peut privilégier une seule famille. Chaque question envoie uniquement son énoncé, ses choix et le format attendu. Aucun fichier privé ni corrigé ne fait partie du message.

La limite de réponse par défaut est de huit jetons. `--max-output-tokens` accepte de 1 à 128. Comparez les résultats à limite identique. Le fournisseur peut compter les jetons de raisonnement ou imposer un minimum. La génération utilise les autres paramètres par défaut du service. Une erreur ou une réponse finale vide interrompt la série sans nouvelle tentative ni export partiel. Les requêtes précédentes peuvent rester facturées. Les vérifications locales utilisent des réponses simulées. La compatibilité de chaque modèle réel reste à vérifier.

## English

From the repository root, replace `MODEL_ID` with an exact model identifier available to your account. The provider and model are required. The example above previews five requests without network access. The example prices are illustrative only.

Set provider-side spending limits and check current rates first. Replace both amounts. Set `--reserve-usd` to an upper estimate per request covering input, generation and any other charges. The client refuses to start if the request limit times the reserve exceeds `--budget-usd`. This per-invocation check depends on your estimates. It cannot enforce the provider’s final bill.

Only after authorizing spend, load the key from a secrets manager, append `--live` and redirect stdout to a fresh file. The client makes 1–1,000 sequential requests from the beginning of the pinned public dataset. A short prefix can represent a single family. Each message contains the public question, choices and format request. No private instructions or answer key are sent.

Output defaults to eight tokens. `--max-output-tokens` accepts 1–128. Compare runs at the same cap. Reasoning tokens may count or models may require a higher minimum. Other generation settings use service defaults. On errors or empty final responses the run stops without retries or partial output. Earlier requests may be billable. Offline tests mock all providers. Individual live model compatibility is unverified.

## Offline tests and scoring / Tests et notation hors ligne

Live output / Format des réponses · `[{"id":"…","raw":"B"}]`. Use a completed `answers.json` / Utilisez un fichier complet `answers.json`.

```bash
node --test public-arena/research/providers/client.test.mjs
node --input-type=module <<'JS'
import fs from 'node:fs';
import {datasetURL,score} from './public-arena/research/sdk.mjs';
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const {rows,...summary} = score(read(datasetURL), read('answers.json'));
console.log(summary);
JS
```
