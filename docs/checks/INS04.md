# INS04: Nested AGENTS.md is hidden from Claude Code

Severity: warn

By default Claude Code reads a nested AGENTS.md only when no CLAUDE.md, .claude/CLAUDE.md, or CLAUDE.local.md exists in that directory or above it.

Official doc: https://code.claude.com/docs/en/memory

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
