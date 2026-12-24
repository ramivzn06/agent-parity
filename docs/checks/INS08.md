# INS08: Root CLAUDE.md and no AGENTS.md

Severity: warn

A root CLAUDE.md with no AGENTS.md leaves Codex and Cursor without the repository instructions. Copilot, OpenCode, and Windsurf can read a root CLAUDE.md.

Official doc: https://cursor.com/docs/rules

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
