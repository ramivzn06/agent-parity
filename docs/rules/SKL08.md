# SKL08

Date verified: 2026-12-24

This page is the provenance record for finding `SKL08`. The shorter check page is [docs/checks/SKL08.md](../checks/SKL08.md).

Severity: warn

## Rationale

The Agent Skills spec says `name` must match the parent directory name. A mismatch makes the skill hard to invoke and can hide it from agents that key discovery on the folder.

## Fix

Rename the folder or the `name` field so they match.

## Official doc

https://agentskills.io/specification

## Examples

- A repository that matches the rationale above produces `SKL08`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://agentskills.io/specification

Checked against the official vendor documentation on 2026-12-24.
