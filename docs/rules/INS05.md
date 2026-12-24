# INS05

Date verified: 2026-12-24

This page is the provenance record for finding `INS05`. The shorter check page is [docs/checks/INS05.md](../checks/INS05.md).

Severity: warn

## Rationale

Codex and Cursor load AGENTS.md. They do not load CLAUDE.md unless Codex is configured with project_doc_fallback_filenames. A nested CLAUDE.md alone is invisible to them.

## Fix

Add AGENTS.md beside that CLAUDE.md, or symlink AGENTS.md to the CLAUDE.md. --fix can create the symlink.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://learn.chatgpt.com/docs/agent-configuration/agents-md

## Examples

- A repository that matches the rationale above produces `INS05`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://learn.chatgpt.com/docs/agent-configuration/agents-md

Checked against the official vendor documentation on 2026-12-24.
