# INS09: Root GEMINI.md and no AGENTS.md

Severity: warn

## Rationale

Gemini CLI reads GEMINI.md by default. Claude Code, Codex, Cursor, OpenCode, and Windsurf do not. Copilot can read a root GEMINI.md on agent surfaces.

## Fix

Add AGENTS.md, or symlink AGENTS.md to GEMINI.md. Gemini CLI still needs GEMINI.md, or context.fileName must list AGENTS.md. --fix can create the AGENTS.md symlink.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://geminicli.com/docs/cli/gemini-md/
