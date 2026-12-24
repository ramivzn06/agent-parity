# INS06

Date verified: 2026-12-24

This page is the provenance record for finding `INS06`. The shorter check page is [docs/checks/INS06.md](../checks/INS06.md).

Severity: error

## Rationale

Claude Code and Gemini CLI expand @path imports. A missing target, a symlink whose target is gone, or an instruction file that cannot be read means those agents never receive the instructions.

## Fix

Restore the target file, or remove the broken import or symlink. --fix does not invent the missing file.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory

## Examples

- A repository that matches the rationale above produces `INS06`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/memory

Checked against the official vendor documentation on 2026-12-24.
