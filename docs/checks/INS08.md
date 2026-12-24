# INS08: Root CLAUDE.md and no AGENTS.md

Severity: warn

## Rationale

A root CLAUDE.md with no AGENTS.md leaves Codex and Cursor without the repository instructions. Copilot, OpenCode, and Windsurf can read a root CLAUDE.md. Gemini CLI reads GEMINI.md by default.

## Fix

Add AGENTS.md, or symlink AGENTS.md to CLAUDE.md, so Codex and Cursor load the same instructions. --fix can create that symlink.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/rules
