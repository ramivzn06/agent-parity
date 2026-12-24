# COP02

Date verified: 2026-12-24

This page is the provenance record for finding `COP02`. The shorter check page is [docs/checks/COP02.md](../checks/COP02.md).

Severity: info

## Rationale

Path-specific instructions in .github/instructions apply only to Copilot. They are not a substitute for AGENTS.md.

## Fix

Keep path-specific Copilot notes in .github/instructions. Put instructions every agent should see in AGENTS.md.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://docs.github.com/en/copilot/reference/custom-instructions-support

## Examples

- A repository that matches the rationale above produces `COP02`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://docs.github.com/en/copilot/reference/custom-instructions-support

Checked against the official vendor documentation on 2026-12-24.
