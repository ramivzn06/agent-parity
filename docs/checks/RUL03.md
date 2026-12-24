# RUL03: Always-on Cursor rules and no AGENTS.md

Severity: warn

## Rationale

An always-on Cursor rule is loaded by Cursor and, by default, by Windsurf. Claude Code, Codex, Copilot, Gemini CLI, and OpenCode do not load .cursor/rules.

## Fix

Put the shared instructions in AGENTS.md. Keep Cursor-only rules in .cursor/rules. --fix does not copy rule text.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/rules
