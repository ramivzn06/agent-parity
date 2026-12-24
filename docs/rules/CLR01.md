# CLR01

Date verified: 2026-12-24

This page is the provenance record for finding `CLR01`. The shorter check page is [docs/checks/CLR01.md](../checks/CLR01.md).

Severity: info

## Rationale

Claude Code loads .claude/rules. Windsurf imports Claude config by default. Codex, Cursor, Copilot, Gemini CLI, and OpenCode do not load those rule files.

## Fix

Put shared instructions in AGENTS.md and import that file from CLAUDE.md. Keep Claude-only rules in .claude/rules.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory

## Examples

- A repository that matches the rationale above produces `CLR01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/memory

Checked against the official vendor documentation on 2026-12-24.
