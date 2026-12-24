# LOC01

Date verified: 2026-12-24

This page is the provenance record for finding `LOC01`. The shorter check page is [docs/checks/LOC01.md](../checks/LOC01.md).

Severity: warn

## Rationale

CLAUDE.local.md and settings.local.json are meant to stay on one machine. A committed copy applies one person's settings to everyone who clones the repository.

## Fix

Remove the file from git and add it to .gitignore. --fix does not delete files.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory

## Examples

- A repository that matches the rationale above produces `LOC01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/memory

Checked against the official vendor documentation on 2026-12-24.
