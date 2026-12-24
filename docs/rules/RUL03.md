# RUL03

Date verified: 2026-12-24

This page is the provenance record for finding `RUL03`. The shorter check page is [docs/checks/RUL03.md](../checks/RUL03.md).

Severity: warn

## Rationale

An always-on Cursor rule is loaded by Cursor and, by default, by Windsurf. Claude Code, Codex, Copilot, Gemini CLI, and OpenCode do not load .cursor/rules.

## Fix

Put the shared instructions in AGENTS.md. Keep Cursor-only rules in .cursor/rules. --fix does not copy rule text.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/rules

## Examples

- A repository that matches the rationale above produces `RUL03`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://cursor.com/docs/rules

Checked against the official vendor documentation on 2026-12-24.
