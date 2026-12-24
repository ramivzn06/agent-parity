# INS07

Date verified: 2026-12-24

This page is the provenance record for finding `INS07`. The shorter check page is [docs/checks/INS07.md](../checks/INS07.md).

Severity: warn

## Rationale

Codex concatenates AGENTS.md from the repository root to the working directory and stops at project_doc_max_bytes, 32 KiB by default. Bytes past that limit are not loaded.

## Fix

Shorten the chain, split guidance into nested files that stay under the budget, or raise project_doc_max_bytes in Codex config. --fix does not edit instruction text.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://learn.chatgpt.com/docs/agent-configuration/agents-md

## Examples

- A repository that matches the rationale above produces `INS07`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://learn.chatgpt.com/docs/agent-configuration/agents-md

Checked against the official vendor documentation on 2026-12-24.
