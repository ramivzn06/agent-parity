# INS09

Date verified: 2026-12-24

This page is the provenance record for finding `INS09`. The shorter check page is [docs/checks/INS09.md](../checks/INS09.md).

Severity: warn

## Rationale

Gemini CLI reads GEMINI.md by default. Claude Code, Codex, Cursor, OpenCode, and Windsurf do not. Copilot can read a root GEMINI.md on agent surfaces.

## Fix

Add AGENTS.md, or symlink AGENTS.md to GEMINI.md. Gemini CLI still needs GEMINI.md, or context.fileName must list AGENTS.md. --fix can create the AGENTS.md symlink.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://geminicli.com/docs/cli/gemini-md/

## Examples

- A repository that matches the rationale above produces `INS09`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://geminicli.com/docs/cli/gemini-md/

Checked against the official vendor documentation on 2026-12-24.
