# Pre-commit hooks

Run agent-parity before each commit. The check only reads the repository. It fails the commit when a finding is at or above the `--fail-on` level, which is `error` by default.

agent-parity checks the whole repository, not only the staged files. Every setup below therefore runs it once per commit and ignores the file list.

## pre-commit

[pre-commit](https://pre-commit.com/) installs the hook from this repository, so it does not need the npm package. Add this to `.pre-commit-config.yaml`:

```yaml
repos:
  - repo: https://github.com/ramivzn06/agent-parity
    rev: v1.1.0 # replace with a released tag or a full commit sha
    hooks:
      - id: agent-parity
```

Then run `pre-commit install`.

The hook is defined in [`.pre-commit-hooks.yaml`](../.pre-commit-hooks.yaml):

```yaml
- id: agent-parity
  name: agent-parity
  entry: agent-parity
  language: node
  pass_filenames: false
  always_run: true
```

`pass_filenames: false` matters. Without it, pre-commit passes the staged file names, and agent-parity would read the first file name as the repository path.

To change the threshold or limit the agents, pass arguments:

```yaml
- id: agent-parity
  args: [--fail-on, warn]
```

## Lefthook

With [Lefthook](https://lefthook.dev/), add this to `lefthook.yml`. It uses the copy installed in the project (`npm install --save-dev github:ramivzn06/agent-parity` until the npm package is published).

```yaml
pre-commit:
  commands:
    agent-parity:
      run: npx --no-install agent-parity --fail-on error
```

## Husky

With [Husky](https://typicode.github.io/husky/), put this in `.husky/pre-commit`:

```sh
npx --no-install agent-parity --fail-on error
```

## Git hooks without a framework

```sh
cat > .git/hooks/pre-commit <<'EOF'
#!/bin/sh
npx --no-install agent-parity --fail-on error
EOF
chmod +x .git/hooks/pre-commit
```

`--fail-on warn` also blocks warnings. `--fail-on none` reports findings without blocking the commit.
