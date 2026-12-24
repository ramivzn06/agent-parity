# INS02: CLAUDE.md points at AGENTS.md in prose

Severity: error

## Rationale

A sentence such as "see AGENTS.md" is not an import. Claude Code expands @AGENTS.md. It does not load AGENTS.md because the prose mentions the filename.

## Fix

Add a line that is exactly @AGENTS.md, or replace CLAUDE.md with a symlink to AGENTS.md. --fix can add the import when CLAUDE.md is a regular file.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory
