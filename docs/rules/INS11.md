# INS11

Date verified: 2026-12-24

This page is the provenance record for finding `INS11`. The shorter check page is [docs/checks/INS11.md](../checks/INS11.md).

Severity: warn

## Rationale

An instruction file can name a relative path or an `npm run`, `pnpm run`, or `yarn run` script that is no longer in the repository. Agents then follow a stale pointer.

The check reads backticked references. It skips globs, URLs, placeholders, and fenced blocks that are clearly examples.

## Fix

Update the instruction file, or restore the missing path or package script.

## Official doc

https://code.claude.com/docs/en/memory

## Examples

- A repository that matches the rationale above produces `INS11`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/memory

Checked against the official vendor documentation on 2026-12-24.
