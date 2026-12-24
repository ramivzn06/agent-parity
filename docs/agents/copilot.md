# GitHub Copilot

Checked against the official docs on 2026-12-24.

## Instructions

Copilot reads `.github/copilot-instructions.md`. Path-specific instructions live in `.github/instructions/**/*.instructions.md` and need `applyTo` frontmatter. Agent surfaces also read `AGENTS.md`, and a root `CLAUDE.md` or `GEMINI.md`. Which surfaces read which file is listed in the custom-instructions support table.

## Skills

Project skills load from `.github/skills`, `.claude/skills`, or `.agents/skills`.

## MCP

Copilot CLI reads project MCP servers from `.mcp.json` and `.github/mcp.json`. It does not read `.vscode/mcp.json`.

## Official docs

- https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions
- https://docs.github.com/en/copilot/reference/custom-instructions-support
- https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills
- https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
