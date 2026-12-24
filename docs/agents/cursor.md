# Cursor

Checked against the official docs on 2026-12-24. The official URLs are cited below. A fetch of those pages from some environments is rewritten to another product's docs; the paths and rules on this page are the Cursor rules already encoded in the checker.

## Instructions

Cursor reads `AGENTS.md` at the repository root and in subdirectories. Project rules live in `.cursor/rules` as `.mdc` files. The Agents Window ignores a plain `.md` file in that folder. `.cursorrules` is the legacy file.

## Skills

Cursor loads `.agents/skills`, `.cursor/skills`, and, for compatibility, `.claude/skills` and `.codex/skills`.

## MCP

Project MCP servers load from `.cursor/mcp.json`.

## Official docs

- https://cursor.com/docs/rules
- https://cursor.com/docs/skills
- https://cursor.com/docs/mcp
