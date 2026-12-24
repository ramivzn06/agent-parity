# INS03: Near-copy instruction files are not linked

Severity: warn

## Rationale

Two files that started as copies, including byte-identical copies, drift as soon as one of them is edited. Agents then disagree even though the files look the same today.

## Fix

Link the files with @AGENTS.md or a symlink so later edits stay shared. --fix can add the import.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory
