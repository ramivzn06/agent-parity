# Gemini CLI

Checked against the official docs on 2026-12-24.

## Instructions

The default context file is `GEMINI.md`. `AGENTS.md` loads only when `context.fileName` in settings lists it. `@file.md` imports are expanded.

## Skills

Workspace skills load from `.gemini/skills` or the `.agents/skills` alias.

## MCP

Project MCP servers use `mcpServers` in `.gemini/settings.json`.

## Official docs

- https://geminicli.com/docs/cli/gemini-md/
- https://geminicli.com/docs/cli/using-agent-skills/
- https://geminicli.com/docs/reference/configuration
