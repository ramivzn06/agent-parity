# INS02

Date verified: 2026-12-24

This page is the provenance record for finding `INS02`. The shorter check page is [docs/checks/INS02.md](../checks/INS02.md).

Severity: error

## Rationale

A sentence such as "see AGENTS.md" is not an import. Claude Code expands @AGENTS.md. It does not load AGENTS.md because the prose mentions the filename.

## Fix

Add a line that is exactly @AGENTS.md, or replace CLAUDE.md with a symlink to AGENTS.md. --fix can add the import when CLAUDE.md is a regular file.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory

## Examples

- A repository that matches the rationale above produces `INS02`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/memory

Checked against the official vendor documentation on 2026-12-24.
