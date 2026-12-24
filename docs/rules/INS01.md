# INS01

Date verified: 2026-12-24

This page is the provenance record for finding `INS01`. The shorter check page is [docs/checks/INS01.md](../checks/INS01.md).

Severity: error

## Rationale

Claude Code reads CLAUDE.md. Codex and Cursor read AGENTS.md. When the two files differ and are not linked, those agents follow different instructions.

## Fix

Keep one source of truth. Put the shared instructions in AGENTS.md and add @AGENTS.md to CLAUDE.md, or make CLAUDE.md a symlink to AGENTS.md. --fix does not rewrite diverging prose.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory

## Examples

- A repository that matches the rationale above produces `INS01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/memory

Checked against the official vendor documentation on 2026-12-24.
