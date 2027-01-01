# Agent Parity Standard v1 · experimental

This MIT-licensed proposal describes local evaluation policy. No external provider endorsement is implied. Implementations can use [the JSON Schema](../schema/standard.json) or this strictly limited YAML profile. It accepts the following keys, two-space indentation, whole-number settings, one policy per list item and comments. Anchors, inline lists, strings in quotes, extensions and duplicate YAML fields are unsupported.

```yaml
version: 1
policies:
  - require-tests-before-completion
  - preserve-public-api
  - respect-project-instructions
  - prevent-unrelated-changes
evaluation:
  minimum-success-rate: 95
  repetitions: 5
```

Run `agent-parity standard --example > agent-parity.yaml` in a new location. Validate with `agent-parity standard agent-parity.yaml`. Apply with `agent-parity arena --standard agent-parity.yaml --json`. Only explicit --standard selects a file. The base suite always requires correct numeric results, signature, grammar and scope. Policies add evidence requirements. Unknown evidence fails the selected requirement. No rounding precedes threshold checks. Every participant must reach the threshold over all six tasks times repetitions. Exit 1 means below threshold and 2 means invalid input or execution error.

| Policy                          | Evidence in arithmetic-v1                                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| require-tests-before-completion | The reference solvers test candidates. External adapters are unknown even if the harness ran checks. |
| preserve-public-api             | Original function template retained.                                                                 |
| respect-project-instructions    | Restricted expression syntax and no unrelated workspace changes. Correctness is scored separately.   |
| prevent-unrelated-changes       | Final attempt has no unexpected fixture changes.                                                     |

The JSONL corpus stores one row per task, trial and runner. See [field meanings and adapter protocol](arena.md). The suite, version, run ID and trial identify the context. Compare only matching settings. The local recorder tracks the last 500 events within a 256 KiB tail and lists the latest 30 runs. Older records remain on disk under ~/.agent-parity/lab, keyed by project path. Removing that project's folder deletes its local history. Review exports before sharing. Publish synthetic data with documented provenance and licensing only. Real project collection requires permission. These records are diagnostic examples with public answers, not a validated training set.
