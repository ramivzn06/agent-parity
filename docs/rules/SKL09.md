# SKL09

Date verified: 2026-12-24

This page is the provenance record for finding `SKL09`. The shorter check page is [docs/checks/SKL09.md](../checks/SKL09.md).

Severity: info

## Rationale

The spec defines `name`, `description`, `license`, `compatibility`, `metadata`, and `allowed-tools`. Claude Code also documents fields such as `disable-model-invocation`, `user-invocable`, and `when_to_use`. Other agents ignore fields they do not document.

## Fix

Keep vendor-only fields only when every agent that loads the skill documents them. Shared skills should stay within the spec fields.

## Official doc

https://agentskills.io/specification

## Examples

- A repository that matches the rationale above produces `SKL09`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://agentskills.io/specification

Checked against the official vendor documentation on 2026-12-24.
