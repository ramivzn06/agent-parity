# Real Repo Arena · v1

[Results / Résultats](results.json) · [Raw answers / Réponses brutes](repo-answers.json) · [Sources](sources.json)

| Project     | Historical fix                                                                                                    | Independent checks before → after | License                 |
| ----------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------- |
| vercel/ms   | [Negative decimal durations](https://github.com/vercel/ms/commit/2669f23e99be0bb6b65d365151884de52434301c)        | 5/8 → 8/8                         | [MIT](ms/LICENSE.txt)   |
| lukeed/clsx | [Ignore functions in class lists](https://github.com/lukeed/clsx/commit/4aff569fea2cc4b1f9fc156f1420b3b9d72ff68f) | 5/8 → 8/8                         | [MIT](clsx/LICENSE.txt) |

## Français

Deux correctifs historiques d’une ligne, deux dépôts publics et 16 tests indépendants. Les modules exacts avant et après correction sont conservés avec leurs licences. Seule l’extension change pour indiquer le format à Node.js. Le vérificateur contrôle les empreintes des fichiers puis exécute les tests sur les deux versions. Il ne lance jamais le texte renvoyé par le modèle.

Qwen2.5-Coder 0.5B Instruct a reçu un objectif en anglais, sept lignes de contexte et les deux lignes candidates dans un ordre fixé. Il a répondu A deux fois et obtenu 1/2, comme le ferait un choix constant. Il s’agit d’une sélection de correctif sur deux extraits. Ce résultat ne mesure ni une réparation autonome du dépôt complet ni la capacité générale du modèle.

Pour vérifier hors ligne, lancez la première commande ci-dessous depuis la racine du dépôt avec Node.js 20 ou plus récent. La seconde séquence permet de refaire les deux inférences dans un dossier vide avec llama.cpp et les poids indiqués. Des différences matérielles ou logicielles peuvent modifier les réponses.

## English

Two historical one-line fixes from two public projects, with 16 independently written checks. The exact upstream modules are stored under Node-compatible extensions. The verifier checks the file hashes before loading the reviewed modules, then checks the two snapshots against the same tests. It never evaluates model responses as code.

Qwen2.5-Coder 0.5B Instruct received an English goal, seven lines of context and two candidate lines in a fixed order. It answered A twice, scoring 1/2, equal to a constant choice. This pilot measures line selection on two excerpts. It cannot establish full-repository repair ability or general model quality.

### Replay offline / Vérifier hors ligne

Node.js 20+ · from the repository root

```sh
node public-arena/research/repos/verify.mjs
```

### Rerun inference / Relancer les inférences

Bash · llama.cpp b12110-cd959bae9 · local server · [Q4_K_M weights](https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF) · 469 MiB

```bash
set -e
arena="$PWD/public-arena/research/repos"
work=$(mktemp -d)
cd "$work"
curl -fL https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF/resolve/ebb2015119c907b064c512bf053e945850b5875f/qwen2.5-coder-0.5b-instruct-q4_k_m.gguf -o weights.gguf
llama-server -m "$work/weights.gguf" --host 127.0.0.1 --port 19467 --alias Qwen --reasoning off &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
curl -fsS --retry 20 --retry-connrefused --retry-delay 1 http://127.0.0.1:19467/health
node "$arena/measure.mjs" "$work/weights.gguf"
node "$arena/verify.mjs" "$work/repo-answers.json"
```

The optional argument to `verify.mjs` accepts a JSON record with a `name` and an ordered `answers` array of `{prompt,raw}` objects. Prompts must match exactly. Replay checks consistency only. A recorded response cannot authenticate its own origin.
