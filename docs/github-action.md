# GitHub Action

The action is defined in [`action.yml`](../action.yml). It runs the committed `dist/cli.js`, prints a pull request annotation for each finding, and can upload SARIF to GitHub code scanning.

## Example

`@v1` follows the latest v1 release. Until the first release is published, pin a full commit sha of `main` instead.

```yaml
name: agent-parity
on:
  pull_request:
permissions:
  contents: read
  security-events: write
jobs:
  parity:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ramivzn06/agent-parity@v1
        with:
          path: "."
          fail-on: error
          sarif-file: agent-parity.sarif
          upload-sarif: "true"
```

A copy of this workflow, using the action from the same repository, is in [`.github/workflows/agent-parity.yml`](../.github/workflows/agent-parity.yml).

## Inputs

| Input          | Default | Meaning                                                         |
| -------------- | ------- | --------------------------------------------------------------- |
| `path`         | `.`     | Repository path to diagnose                                     |
| `fail-on`      | `error` | Exit non-zero on `error`, `warn`, or `none`                     |
| `agents`       | empty   | Comma-separated agent ids. Empty means every supported agent    |
| `sarif-file`   | empty   | If set, write a SARIF 2.1.0 report to this path                 |
| `upload-sarif` | `false` | Upload that SARIF file with `github/codeql-action/upload-sarif` |

`upload-sarif: "true"` needs `security-events: write`. The SARIF file uses repository-relative paths and a start line, so findings can show in code scanning.

## JSON and SARIF

The CLI writes the same findings as JSON or SARIF:

```bash
node dist/cli.js --json
node dist/cli.js --sarif
```

SARIF rules include a help link to the matching page under `docs/checks/`.
