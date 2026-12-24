# GitHub Copilot

Checked against the official docs on 2026-12-24.

## Instructions

Copilot reads `.github/copilot-instructions.md`. Path-specific instructions live in `.github/instructions/**/*.instructions.md` and need `applyTo` frontmatter. Agent surfaces also read `AGENTS.md`, and a root `CLAUDE.md` or `GEMINI.md`. Copilot code review on GitHub.com also reads `REVIEW.md`. Which surfaces read which file is listed in https://docs.github.com/en/copilot/reference/custom-instructions-support.

Copilot Chat on GitHub.com does not list `AGENTS.md`. Copilot cloud agent, Copilot CLI, and Copilot Chat in VS Code do.

## Skills

Project skills load from `.github/skills`, `.claude/skills`, or `.agents/skills`.

## MCP

Copilot CLI reads project MCP servers from `.mcp.json` and `.github/mcp.json`. It does not read `.vscode/mcp.json`. See https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers.

Current VS Code Copilot docs say the native workspace file is `.mcp.json`. `.vscode/mcp.json` is the deprecated Local harness file. The scanner still reads `.vscode/mcp.json` because existing repositories still commit it. See https://code.visualstudio.com/docs/agents/reference/mcp-configuration.

## Ignore

Copilot content exclusion is a GitHub repository, organization, or enterprise setting, not a repository ignore file. https://docs.github.com/en/copilot/how-tos/configure-content-exclusion/exclude-content-from-copilot

## Official docs

- https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions
- https://docs.github.com/en/copilot/reference/custom-instructions-support
- https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills
- https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
