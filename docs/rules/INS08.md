# INS08

Date verified: 2026-12-24

This page is the provenance record for finding `INS08`. The shorter check page is [docs/checks/INS08.md](../checks/INS08.md).

Severity: warn

## Rationale

A root CLAUDE.md with no AGENTS.md leaves Codex and Cursor without the repository instructions. Copilot, OpenCode, and Windsurf can read a root CLAUDE.md. Gemini CLI reads GEMINI.md by default.

## Fix

Add AGENTS.md, or symlink AGENTS.md to CLAUDE.md, so Codex and Cursor load the same instructions. --fix can create that symlink.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/rules

## Examples

- A repository that matches the rationale above produces `INS08`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://cursor.com/docs/rules

Checked against the official vendor documentation on 2026-12-24.
