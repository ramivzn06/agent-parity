# CLR01: Always-on Claude rules

Severity: info

## Rationale

Claude Code loads .claude/rules. Windsurf imports Claude config by default. Codex, Cursor, Copilot, Gemini CLI, and OpenCode do not load those rule files.

## Fix

Put shared instructions in AGENTS.md and import that file from CLAUDE.md. Keep Claude-only rules in .claude/rules.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory
