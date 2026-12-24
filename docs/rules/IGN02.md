# IGN02

Date verified: 2026-12-24

This page is the provenance record for finding `IGN02`. The shorter check page is [docs/checks/IGN02.md](../checks/IGN02.md).

Severity: warn

## Rationale

A sensitive pattern such as `.env*`, `*.pem`, or `secrets/**` can be excluded for one agent and left visible to another agent that also has ignore coverage.

## Fix

Copy the sensitive patterns into every ignore mechanism the repository uses.

## Official doc

https://code.claude.com/docs/en/permissions

## Examples

- A repository that matches the rationale above produces `IGN02`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/permissions

Checked against the official vendor documentation on 2026-12-24.
