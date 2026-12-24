# Codex

Checked against the official docs on 2026-12-24.

## Instructions

Codex reads `AGENTS.override.md`, then `AGENTS.md`, from the git root down to the working directory. It includes at most one file per directory and skips empty files. The combined size stops at `project_doc_max_bytes`, 32 KiB by default. `CLAUDE.md` is read only when it is listed in `project_doc_fallback_filenames`.

## Skills

Repository skills load from `.agents/skills`, from the working directory up to the repository root.

## MCP

Project MCP servers use `[mcp_servers]` in a trusted `.codex/config.toml`.

## Official docs

- https://learn.chatgpt.com/docs/agent-configuration/agents-md
- https://learn.chatgpt.com/docs/build-skills
- https://learn.chatgpt.com/docs/config-file/config-reference
