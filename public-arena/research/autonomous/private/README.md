# Private evaluation · Évaluation privée

## English

Compare a local agent patch with a trusted Git repository's current commit. Nothing is published. Run from this directory on a dedicated, trusted machine with a local Docker daemon and a preloaded, trusted image containing your dependencies, /bin/sh and tar. The runner never downloads an image. The example uses fictional paths.

```sh
python3 -B evaluate.py /local/project /local/candidate.patch \
  --allow src/api.py --allow src/types.py \
  --image company-tests:local \
  --accept 'python -B -m unittest tests.ticket' \
  --regress 'python -B -m unittest tests.existing'
```

Generate your patch separately. Pass explicit existing source paths, never the independent tests. Use trusted commands with exit 0 for success, 1 for a failed assertion and another code for infrastructure errors. Tools that use 1 for setup errors can misclassify failures. Each command runs separately on both revisions.

- Exit 0 requires a failing ticket before, a passing ticket after and green regression tests on both revisions.
- Exit 1 means the patch fails an evaluation. Exit 2 means invalid baseline or ungraded. Check the image, command, clean checkout, valid patch and file permissions first.
- Output contains only status, changed file count and test booleans. No logs, names or diffs. The local Docker daemon can see commands and snapshots. Never put secrets in command arguments or tracked files.

Only clean tracked SHA-1 repositories with regular files, up to 20,000 files, 32 MiB and a 1 MiB patch. No symlinks, submodules, LFS materialization, new files or deletions. Git archive attributes apply. The private temporary Git index reads local objects. The source checkout stays unchanged. Four disposable containers run without network access or host directories, with 128 MiB of temporary workspace and a 90-second limit per command. Use a disposable VM for untrusted agents. Docker shares the kernel, and malicious code may manipulate test results.

## Français

Comparez le correctif produit par votre agent au dernier commit local d’un dépôt de confiance. Le programme ne publie rien. Depuis ce dossier, lancez la commande ci-dessus sur une machine dédiée avec un moteur Docker local. Préparez une image de confiance contenant les dépendances, /bin/sh et tar. Aucun téléchargement automatique. Les chemins de l’exemple sont fictifs.

Indiquez les fichiers sources autorisés avec --allow. Gardez les tests indépendants hors de ce périmètre. Chaque commande doit renvoyer 0 en cas de réussite, 1 en cas d’échec du test et un autre code pour une erreur technique. Une erreur de configuration qui renvoie 1 peut fausser le diagnostic.

- Code 0 si le test du ticket échoue avant et réussit après, et si les tests existants réussissent sur les deux versions.
- Code 1 si le correctif échoue. Code 2 si la référence est invalide ou si le résultat reste indéterminé. Vérifiez l’image locale, les commandes, les fichiers suivis, le correctif et les droits d’accès.
- Le rapport contient seulement le verdict, le nombre de fichiers modifiés et les résultats des tests. Le moteur Docker local reçoit les commandes et les archives. Excluez les secrets des arguments et des fichiers suivis.

Dépôt Git SHA-1 sans modification locale des fichiers suivis. Limites de 20 000 fichiers ordinaires, 32 Mio et 1 Mio pour le correctif. Aucun lien symbolique, sous-module, ajout ou retrait de fichier. Git conserve les pointeurs LFS et applique les attributs d’archivage. Un index temporaire lit les objets locaux sans modifier les sources. Les quatre conteneurs jetables fonctionnent sans réseau ni dossier hôte, avec un espace temporaire de 128 Mio et 90 secondes par commande. Pour du code non fiable, utilisez une machine virtuelle jetable. Docker partage le noyau et du code malveillant peut fausser les résultats.

## Synthetic checks · Vérification sur données fictives

```sh
python3 -B -m unittest -v
PARITY_PRIVATE_IMAGE=alpine:3.21 python3 -B -m unittest -v
```

The second command requires a preloaded image. La deuxième commande nécessite une image déjà installée. The two-file fixture checks both a successful fix and an induced regression. Le scénario à deux fichiers vérifie une correction réussie puis une régression provoquée.
