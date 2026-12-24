# Windsurf and Devin CLI

Checked against the official docs on 2026-12-24. Windsurf rules are documented on the Devin CLI pages.

## Instructions

Devin CLI reads `AGENTS.md`, `AGENTS.local.md`, `AGENT.md`, `.windsurfrules`, and `CLAUDE.md` as always-on rules. The checker reports those instruction files in the matrix. Preferred rule files are `.devin/rules/*.md`. Legacy files are `.windsurf/rules/*.md` and `.windsurf/global_rules.md`. Devin CLI also reads `.cursor/rules/*.md` and `*.mdc`. Imports from other tools are controlled by `read_config_from`, which defaults to agents standard, Cursor, Windsurf, and Claude.

## Skills

Project skills load from `.devin/skills`, `.windsurf/skills`, and `.agents/skills`. Devin CLI also reads `.claude/skills`, `.github/skills`, `.codex/skills`, and `.kiro/skills`.

## MCP

Project MCP servers load from `.devin/mcp_config.json`. The legacy Windsurf file is `.windsurf/mcp_config.json`. Secret references use `${env:VAR}`. See https://docs.devin.ai/cli/extensibility/mcp/configuration.

## Ignore

Standalone Devin CLI respects `.gitignore` only. It does not enforce `.devinignore`, `.codeiumignore`, or `.windsurfignore`. https://docs.devin.ai/cli/extensibility/configuration

Devin Desktop reads `.devinignore`. https://docs.devin.ai/desktop/context-awareness/devin-ignore

## Official docs

- https://docs.devin.ai/cli/extensibility/rules
- https://docs.devin.ai/cli/extensibility/skills
- https://docs.devin.ai/cli/extensibility/mcp/configuration
