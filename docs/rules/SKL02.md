# SKL02

Date verified: 2026-12-24

This page is the provenance record for finding `SKL02`. The shorter check page is [docs/checks/SKL02.md](../checks/SKL02.md).

Severity: warn

## Rationale

Codex loads .agents/skills. Gemini CLI loads .gemini/skills or .agents/skills. A skill that exists only under .claude/skills is invisible to both. Cursor, Copilot, and OpenCode also read .claude/skills.

## Fix

Add the skill under .agents/skills, or symlink .agents/skills to ../.claude/skills when .agents/skills does not already exist. --fix can create that symlink when the skill is not plugin-only.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://learn.chatgpt.com/docs/build-skills

## Examples

- A repository that matches the rationale above produces `SKL02`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://learn.chatgpt.com/docs/build-skills

Checked against the official vendor documentation on 2026-12-24.
