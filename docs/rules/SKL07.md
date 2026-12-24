# SKL07

Date verified: 2026-12-24

This page is the provenance record for finding `SKL07`. The shorter check page is [docs/checks/SKL07.md](../checks/SKL07.md).

Severity: warn

## Rationale

The Agent Skills spec requires a non-empty `description` of at most 1024 characters. Agents use that text to decide when to load the skill.

## Fix

Add a description that says what the skill does and when to use it.

## Official doc

https://agentskills.io/specification

## Examples

- A repository that matches the rationale above produces `SKL07`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://agentskills.io/specification

Checked against the official vendor documentation on 2026-12-24.
