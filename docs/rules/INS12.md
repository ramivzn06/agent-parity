# INS12

Date verified: 2026-12-24

This page is the provenance record for finding `INS12`. The shorter check page is [docs/checks/INS12.md](../checks/INS12.md).

Severity: warn

## Rationale

Each agent loads a different set of instruction files. INS12 warns when that loaded context is over a token budget, 8000 by default. The estimate is UTF-8 bytes divided by 4. Set `instructionTokenBudget` in `agent-parity.config.json` to change the budget.

For Codex, the same check also reports which `AGENTS.md` file is truncated when the combined chain exceeds `project_doc_max_bytes`, 32 KiB by default, and by how many bytes.

## Fix

Shorten the loaded instructions, split nested guidance, or raise the budget.

## Official doc

https://learn.chatgpt.com/docs/agent-configuration/agents-md

## Examples

- A repository that matches the rationale above produces `INS12`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://learn.chatgpt.com/docs/agent-configuration/agents-md

Checked against the official vendor documentation on 2026-12-24.
