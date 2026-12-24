# SKL05

Date verified: 2026-12-24

This page is the provenance record for finding `SKL05`. The shorter check page is [docs/checks/SKL05.md](../checks/SKL05.md).

Severity: warn

## Rationale

Some skill directories are read by only one agent. Other agents never see those skills unless the same skill is also in a directory they scan.

## Fix

Place a copy, or a symlink, in a directory each agent scans. .agents/skills is the directory Codex, Cursor, Copilot, Gemini CLI, OpenCode, and Windsurf share. Claude Code still needs .claude/skills. --fix does not copy these directories.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/skills

## Examples

- A repository that matches the rationale above produces `SKL05`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://cursor.com/docs/skills

Checked against the official vendor documentation on 2026-12-24.
