# INS01: CLAUDE.md and AGENTS.md diverge

Severity: error

## Rationale

Claude Code reads CLAUDE.md. Codex and Cursor read AGENTS.md. When the two files differ and are not linked, those agents follow different instructions.

## Fix

Keep one source of truth. Put the shared instructions in AGENTS.md and add @AGENTS.md to CLAUDE.md, or make CLAUDE.md a symlink to AGENTS.md. --fix does not rewrite diverging prose.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory
