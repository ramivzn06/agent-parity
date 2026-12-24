# WIN01: Windsurf rule files

Severity: warn

Windsurf and Devin load .windsurfrules, .windsurf/rules, and .devin/rules. The other agents in this report do not.

Official doc: https://docs.devin.ai/cli/extensibility/rules

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
