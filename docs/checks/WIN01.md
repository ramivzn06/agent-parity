# WIN01: Windsurf rule files

Severity: warn

## Rationale

Windsurf and Devin load .windsurfrules, .windsurf/rules, and .devin/rules. The other agents in this report do not.

## Fix

Put shared instructions in AGENTS.md. Keep Windsurf-only rules in .devin/rules. --fix does not rewrite rule files.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://docs.devin.ai/cli/extensibility/rules
