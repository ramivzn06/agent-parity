# Cursor

Checked against the official docs on 2026-12-24. The official URLs are cited below. A fetch of those pages from some environments is rewritten to another product's docs; the paths and rules on this page are the Cursor rules already encoded in the checker.

## Instructions

Cursor reads `AGENTS.md` at the repository root and in subdirectories. Project rules live in `.cursor/rules` as `.mdc` files. The Agents Window ignores a plain `.md` file in that folder. `.cursorrules` is the legacy file.

Whether Cursor reads `CLAUDE.md` could not be verified here: fetches of `https://cursor.com/docs/rules` and `https://cursor.com/help/customization/rules` were rewritten to another product's docs. The checker still treats Cursor as loading `AGENTS.md`, not `CLAUDE.md`.

## Skills

The official skills URL is https://cursor.com/docs/skills. A fetch of that page from this environment was rewritten, so the skill directories already encoded in the checker were not changed. The checker still looks at `.agents/skills`, `.cursor/skills`, `.claude/skills`, and `.codex/skills`.

## MCP

Project MCP servers load from `.cursor/mcp.json`. The fetched MCP page documents `${env:NAME}` interpolation. That fetch was rewritten to another product's docs; the official URL remains https://cursor.com/docs/mcp.

## Ignore

Cursor reads `.cursorignore`. Official URL: https://cursor.com/docs/context/ignore-files. A fetch of that page from this environment was rewritten.

## Official docs

- https://cursor.com/docs/rules
- https://cursor.com/docs/skills
- https://cursor.com/docs/mcp
