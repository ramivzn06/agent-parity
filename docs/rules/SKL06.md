# SKL06

Date verified: 2026-12-24

This page is the provenance record for finding `SKL06`. The shorter check page is [docs/checks/SKL06.md](../checks/SKL06.md).

Severity: warn

## Rationale

The Agent Skills spec requires `name` in `SKILL.md` frontmatter. The name is 1-64 characters, lowercase letters, numbers, and single hyphens, and it must not start or end with a hyphen.

## Fix

Add a valid `name` field.

## Official doc

https://agentskills.io/specification

## Examples

- A repository that matches the rationale above produces `SKL06`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://agentskills.io/specification

Checked against the official vendor documentation on 2026-12-24.
