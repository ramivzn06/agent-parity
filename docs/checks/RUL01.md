# RUL01: Legacy .cursorrules

Severity: warn

## Rationale

.cursorrules is the legacy Cursor rules file. Current Cursor project rules live in .cursor/rules as .mdc files. Other agents do not load .cursorrules.

## Fix

Move shared instructions to AGENTS.md and Cursor-specific rules to .cursor/rules/\*.mdc. --fix does not rewrite rule files.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/rules
