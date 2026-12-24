# INS05: Nested CLAUDE.md has no AGENTS.md beside it

Severity: warn

## Rationale

Codex and Cursor load AGENTS.md. They do not load CLAUDE.md unless Codex is configured with project_doc_fallback_filenames. A nested CLAUDE.md alone is invisible to them.

## Fix

Add AGENTS.md beside that CLAUDE.md, or symlink AGENTS.md to the CLAUDE.md. --fix can create the symlink.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://learn.chatgpt.com/docs/agent-configuration/agents-md
