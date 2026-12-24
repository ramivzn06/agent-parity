# RUL02

Date verified: 2026-12-24

This page is the provenance record for finding `RUL02`. The shorter check page is [docs/checks/RUL02.md](../checks/RUL02.md).

Severity: warn

## Rationale

The Cursor Agents Window ignores a plain .md file in .cursor/rules. Use .mdc, or put shared instructions in AGENTS.md. Devin CLI still reads .cursor/rules/\*.md.

## Fix

Rename the file to .mdc and add frontmatter, or move the shared text into AGENTS.md. --fix does not rename rule files.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/rules

## Examples

- A repository that matches the rationale above produces `RUL02`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://cursor.com/docs/rules

Checked against the official vendor documentation on 2026-12-24.
