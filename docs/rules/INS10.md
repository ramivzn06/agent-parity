# INS10

Date verified: 2026-12-24

This page is the provenance record for finding `INS10`. The shorter check page is [docs/checks/INS10.md](../checks/INS10.md).

Severity: warn

## Rationale

Copilot reads .github/copilot-instructions.md. The other agents in this report do not. Shared instructions belong in AGENTS.md.

## Fix

Copy the shared instructions into AGENTS.md and keep Copilot-specific notes in the Copilot file. --fix does not copy instruction text.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions

## Examples

- A repository that matches the rationale above produces `INS10`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions

Checked against the official vendor documentation on 2026-12-24.
