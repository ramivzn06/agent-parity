# SKL01

Date verified: 2026-12-24

This page is the provenance record for finding `SKL01`. The shorter check page is [docs/checks/SKL01.md](../checks/SKL01.md).

Severity: error

## Rationale

Claude Code loads project skills from .claude/skills. A skill that exists only under .agents/skills is invisible to Claude Code.

## Fix

Add the same skill under .claude/skills, or symlink .claude/skills to ../.agents/skills when .claude/skills does not already exist. --fix can create that symlink for root skills.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/skills

## Examples

- A repository that matches the rationale above produces `SKL01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/skills

Checked against the official vendor documentation on 2026-12-24.
