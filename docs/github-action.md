# GitHub Action

The action is defined in [`action.yml`](../action.yml). It runs the committed `dist/cli.js`, prints a pull request annotation for each finding, can upload SARIF to GitHub code scanning, and can comment a score summary on the pull request.

## Example

`@v1` follows the latest v1 release. Pin a full release commit SHA for reproducibility.

```yaml
name: agent-parity
on:
  pull_request:
permissions:
  contents: read
  security-events: write
  pull-requests: write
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
          comment-pr: "true"
```

A copy of this workflow, using the action from the same repository, is in [`.github/workflows/agent-parity.yml`](../.github/workflows/agent-parity.yml).

## Inputs

| Input          | Default | Meaning                                                              |
| -------------- | ------- | -------------------------------------------------------------------- |
| `path`         | `.`     | Repository path to diagnose                                          |
| `fail-on`      | `error` | Choose `error`, `warn` or `none` to disable the threshold            |
| `agents`       | empty   | Comma-separated agent ids. Empty uses configured agents or discovery |
| `sarif-file`   | empty   | If set, write a SARIF 2.1.0 report to this path                      |
| `upload-sarif` | `false` | Upload that SARIF file with `github/codeql-action/upload-sarif`      |
| `comment-pr`   | `false` | Comment or update a score summary on the pull request                |

`upload-sarif: "true"` needs `security-events: write`. `comment-pr: "true"` needs `pull-requests: write`. The SARIF file uses repository-relative paths and a start line, so findings can show in code scanning. The comment is updated in place on later runs.

## JSON and SARIF

The CLI writes the same findings as JSON or SARIF:

```bash
node dist/cli.js --json
node dist/cli.js --sarif
```

SARIF rules include a help link to the matching page under `docs/checks/`.

The Action runs one scan. It generates the report and annotations before enforcing the threshold. Comments are skipped on fork PRs. For a read-only job, omit the two write permissions and disable comments and SARIF uploads.

## Check only regressions (2.0 source build)

In a checkout containing this Action, fetch the base revision and compare it with the checked-out tree.

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- uses: ./
  with:
    base-ref: ${{ github.event.pull_request.base.sha }}
    fail-on: warn
```

An empty base keeps the full scan. With a base, error blocks new errors. Warn also blocks new warnings and lost sources. None reports changes without blocking. Invalid revisions fail the run. The job summary and optional same-repository comment show source counts and changes. See agent-parity-diff.json for the full delta. SARIF and the regular JSON still describe the entire current tree.

The comparison counts instructions, imports, always-on rules, skills and MCP names. It cannot confirm what a running client selected. It reads Git blobs without checking out another branch, skips submodules and limits each snapshot to 128 MiB including overhead. Use a smaller project path for larger repositories. External or unresolved snapshot links can stop the comparison.

## Enforce visibility tests (2.1 source build)

Add `verify: "true"` under the Action’s `with` block and commit agent-parity.tests.json in the selected project directory. The default is off. This gate runs independently of fail-on and base-ref. An uncertain result blocks the gate. Inspect the job summary or agent-parity-verify.json for details. Review changes to the suite alongside changes to project rules.
