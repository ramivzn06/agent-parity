# RUL03: Always-on Cursor rules and no AGENTS.md

Severity: warn

An always-on Cursor rule is loaded by Cursor and, by default, by Windsurf. Claude Code, Codex, Copilot, Gemini CLI, and OpenCode do not load .cursor/rules.

Official doc: https://cursor.com/docs/rules

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
