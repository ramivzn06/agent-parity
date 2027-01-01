# Arithmetic v1 · Vérification / Verification

[Comparer les styles](https://ramivzn06.github.io/agent-parity/styles.html?lang=fr) · [Compare styles](https://ramivzn06.github.io/agent-parity/styles.html?lang=en)

## Français

Deux modèles Qwen2.5-Coder Instruct quantifiés en Q4_K_M ont produit les réponses sur un Mac Apple Silicon. Le programme transmet la tâche directement au modèle. Ce test ne mesure donc ni la découverte de fichiers par un agent ni sa capacité générale à modifier un dépôt.

Chaque modèle traite six tâches publiques une fois par style. Le score compte les tâches qui passent les six vérifications numériques et respectent le format. Une erreur donne droit à une seconde proposition avec la réponse précédente et le diagnostic. Le classement départage les ex æquo par les réussites immédiates. La note maximale vaut six.

- **Direct** donne l’objectif et les contraintes de sortie.
- **Exemples** ajoute deux couples d’entrées et leurs résultats.
- **Structuré** ajoute aux exemples une liste de vérifications.

Les trois styles utilisent le même message système. Après un échec, les styles avec exemples incluent aussi le premier contre-exemple disponible. Le programme insère l’expression brute, sans les espaces de bord, dans un gabarit fixe. Un analyseur restreint vérifie la formule sans exécuter de JavaScript arbitraire. Les tests et les tâches sont ceux du moteur Studio à la révision 021d58a. Les fichiers contiennent chaque requête et chaque réponse brute.

**Vérifier hors ligne** avec Node.js 20 ou plus récent depuis la racine du dépôt. La commande anglaise ci-dessous recalcule les 36 résultats et les compare au classement. Modifier une note ou une réponse sans mettre le reste à jour fait échouer la vérification. Cela ne certifie pas l’identité du modèle. Pour refaire les inférences, utilisez les commandes plus bas. Les téléchargements représentent environ 1,6 Go.

Une deuxième exécution sur la même machine a produit les mêmes fichiers octet pour octet. Cette répétition déterministe ne constitue pas un nouvel échantillon indépendant. Une autre version du moteur ou un autre matériel peut changer les sorties.

## English

Two Qwen2.5-Coder Instruct models ran locally on Apple Silicon with Q4_K_M weights. This evaluates arithmetic expressions given explicit instructions. It does not evaluate file discovery or general repository editing.

Each model gets one trial per style on each of six public tasks. A point requires valid output and all six numerical checks. After a failure the model gets one retry with its previous submission and feedback. First-pass successes break ties. Six points is the maximum.

- **Direct** provides the goal and output constraints.
- **Examples** adds two input pairs with expected outputs.
- **Structured** adds a checklist to the examples.

The system message is identical across styles. On retry the example-based styles also receive the first available counterexample. The harness trims outer whitespace and inserts the raw expression into a fixed function template. A restricted parser checks the arithmetic without executing arbitrary JavaScript. The tasks and grader are a frozen copy of the Studio engine at revision 021d58a. Evidence includes every request and raw completion.

**Offline replay** requires Node.js 20+ from the repository root. This recalculates all 36 results and checks the published ranking data. It verifies internal consistency, not model provenance. A second inference run on the same machine reproduced the files byte for byte. A deterministic repeat is not independent evidence. Hardware or runtime changes can affect outputs.

```sh
node public-arena/verify.mjs
```

## Refaire les inférences / Repeat inference

Bash · llama.cpp b12110-cd959bae9 · Node.js 20+ · ~1.6 GB · temperature 0 · seed 42 · 96 tokens

```bash
set -e
work=$(mktemp -d)
for size in 0.5 1.5; do
  url=$(node -p "require('./public-arena/styles.json').models.find(m=>m.name.includes('$size'+'B')).url")
  curl -fL "$url" -o "$work/$size.gguf"
done
llama-server -m "$work/0.5.gguf" --host 127.0.0.1 --port 19360 -c 2048 -np 1 --alias Qwen &
small=$!
llama-server -m "$work/1.5.gguf" --host 127.0.0.1 --port 19361 -c 2048 -np 1 --alias Qwen &
large=$!
trap 'kill "$small" "$large" 2>/dev/null || true' EXIT
for port in 19360 19361; do
  curl -fsS --retry 20 --retry-connrefused --retry-delay 1 "http://127.0.0.1:$port/health"
done
node public-arena/verify.mjs --measure "$work" "$work/replay"
diff -ru public-arena/evidence "$work/replay/evidence"
diff -u public-arena/styles.json "$work/replay/styles.json"
```

[0.5B weights](https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF) · [1.5B weights](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF) · [llama.cpp](https://github.com/ggml-org/llama.cpp/tree/cd959bae9)
