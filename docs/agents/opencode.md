# OpenCode

Checked against the official docs on 2026-12-24.

## Instructions

OpenCode reads `AGENTS.md`. In a directory with no `AGENTS.md`, it reads `CLAUDE.md` instead.

The `instructions` array in `opencode.json` adds files, globs, or URLs after the discovered `AGENTS.md` files. See https://opencode.ai/docs/instructions/.

## Skills

Project skills load from `.opencode/skills`, `.claude/skills`, and `.agents/skills`.

## MCP

Project MCP servers load from `opencode.json` or `opencode.jsonc`. Current docs place servers under `mcp.servers`. The checker also accepts the earlier flat `mcp` map. Environment references use `{env:NAME}`. See https://opencode.ai/docs/mcp-servers/.

## Ignore

The current OpenCode tools page does not document a repository ignore file. https://opencode.ai/docs/tools/

## Official docs

- https://opencode.ai/docs/instructions/
- https://opencode.ai/docs/skills/
- https://opencode.ai/docs/mcp-servers/
