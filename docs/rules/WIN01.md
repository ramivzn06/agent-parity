# WIN01

Date verified: 2026-12-24

This page is the provenance record for finding `WIN01`. The shorter check page is [docs/checks/WIN01.md](../checks/WIN01.md).

Severity: warn

## Rationale

Windsurf and Devin load .windsurfrules, .windsurf/rules, and .devin/rules. The other agents in this report do not.

## Fix

Put shared instructions in AGENTS.md. Keep Windsurf-only rules in .devin/rules. --fix does not rewrite rule files.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://docs.devin.ai/cli/extensibility/rules

## Examples

- A repository that matches the rationale above produces `WIN01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://docs.devin.ai/cli/extensibility/rules

Checked against the official vendor documentation on 2026-12-24.
