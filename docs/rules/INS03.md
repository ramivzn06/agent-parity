# INS03

Date verified: 2026-12-24

This page is the provenance record for finding `INS03`. The shorter check page is [docs/checks/INS03.md](../checks/INS03.md).

Severity: warn

## Rationale

Two files that started as copies, including byte-identical copies, drift as soon as one of them is edited. Agents then disagree even though the files look the same today.

## Fix

Link the files with @AGENTS.md or a symlink so later edits stay shared. --fix can add the import.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory

## Examples

- A repository that matches the rationale above produces `INS03`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/memory

Checked against the official vendor documentation on 2026-12-24.
