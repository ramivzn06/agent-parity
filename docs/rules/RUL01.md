# RUL01

Date verified: 2026-12-24

This page is the provenance record for finding `RUL01`. The shorter check page is [docs/checks/RUL01.md](../checks/RUL01.md).

Severity: warn

## Rationale

.cursorrules is the legacy Cursor rules file. Current Cursor project rules live in .cursor/rules as .mdc files. Other agents do not load .cursorrules.

## Fix

Move shared instructions to AGENTS.md and Cursor-specific rules to .cursor/rules/\*.mdc. --fix does not rewrite rule files.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/rules

## Examples

- A repository that matches the rationale above produces `RUL01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://cursor.com/docs/rules

Checked against the official vendor documentation on 2026-12-24.
