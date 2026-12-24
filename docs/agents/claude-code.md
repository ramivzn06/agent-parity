# Claude Code

Checked against the official docs on 2026-12-24.

## Instructions

Claude Code reads `CLAUDE.md` or `.claude/CLAUDE.md`. `CLAUDE.local.md` also counts as a Claude file. By default it reads `AGENTS.md` and `.claude/AGENTS.md` only when no `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md` exists in the working directory or above it. A `CLAUDE.md` that contains `@AGENTS.md` includes that file. A sentence that only mentions `AGENTS.md` does not. `@path` imports are expanded. `.claude/rules` holds Claude rules. Claude Code does not read `AGENTS.md` under `.agents/`.

## Skills

Project skills load from `.claude/skills`.

## MCP

Project MCP servers load from `.mcp.json`.

## Official docs

- https://code.claude.com/docs/en/memory
- https://code.claude.com/docs/en/skills
- https://code.claude.com/docs/en/mcp
