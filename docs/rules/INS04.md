# INS04

Date verified: 2026-12-24

This page is the provenance record for finding `INS04`. The shorter check page is [docs/checks/INS04.md](../checks/INS04.md).

Severity: warn

## Rationale

By default Claude Code reads AGENTS.md only when no CLAUDE.md, .claude/CLAUDE.md, or CLAUDE.local.md exists in the working directory or above it. A nested AGENTS.md under a CLAUDE.md is not loaded.

## Fix

Add CLAUDE.md beside the nested AGENTS.md with an @AGENTS.md import, or move the nested instructions into a file Claude Code already loads. --fix can add the nested import.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory

## Examples

- A repository that matches the rationale above produces `INS04`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/memory

Checked against the official vendor documentation on 2026-12-24.
