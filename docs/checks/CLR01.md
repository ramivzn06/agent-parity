# CLR01: Always-on Claude rules

Severity: info

Claude Code loads .claude/rules. Windsurf imports Claude config by default. Codex, Cursor, Copilot, Gemini CLI, and OpenCode do not load those rule files.

Official doc: https://code.claude.com/docs/en/memory

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
