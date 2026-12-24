# SKL05: Skills sit in a directory only some agents scan

Severity: warn

## Rationale

Some skill directories are read by only one agent. Other agents never see those skills unless the same skill is also in a directory they scan.

## Fix

Place a copy, or a symlink, in a directory each agent scans. .agents/skills is the directory Codex, Cursor, Copilot, Gemini CLI, OpenCode, and Windsurf share. Claude Code still needs .claude/skills. --fix does not copy these directories.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/skills
