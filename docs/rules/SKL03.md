# SKL03

Date verified: 2026-12-24

This page is the provenance record for finding `SKL03`. The shorter check page is [docs/checks/SKL03.md](../checks/SKL03.md).

Severity: warn

## Rationale

Skills outside the directories an agent scans are not loaded unless the instruction files point at them.

## Fix

Move the skill into a directory the agents scan, or cite the skill path in the instruction files. --fix does not move skill folders.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/skills

## Examples

- A repository that matches the rationale above produces `SKL03`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/skills

Checked against the official vendor documentation on 2026-12-24.
