# EXT01

Date verified: 2026-12-24

This page is the provenance record for finding `EXT01`. The shorter check page is [docs/checks/EXT01.md](../checks/EXT01.md).

Severity: info

## Rationale

Project slash commands, subagents, hooks, and prompt files usually live in one agent's directory. Other agents do not load that directory.

Verified paths:

- Claude Code: `.claude/commands`, `.claude/agents`, hooks in `.claude/settings.json`. https://code.claude.com/docs/en/skills https://code.claude.com/docs/en/sub-agents https://code.claude.com/docs/en/hooks
- Cursor: `.cursor/agents`, `.cursor/hooks.json`. Cursor also reads `.claude/agents`. https://cursor.com/docs/subagents https://cursor.com/docs/hooks
- Copilot: `.github/agents`, `.github/prompts/*.prompt.md`. https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/create-custom-agents https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-files
- Gemini CLI: `.gemini/commands/*.toml`, hooks in `.gemini/settings.json`. https://geminicli.com/docs/cli/custom-commands/ https://geminicli.com/docs/hooks/
- OpenCode: `.opencode/commands`, `.opencode/agents`. https://opencode.ai/docs/commands/ https://opencode.ai/docs/agents/

Not flagged, because the current official docs do not confirm a project path:

- Cursor `.cursor/commands`. The former commands page no longer documents that directory.
- Codex `.codex/prompts`. Official docs place custom prompts in `~/.codex/prompts` and mark them deprecated.

## Fix

Copy the file into each agent directory that should load it, or keep it agent-specific on purpose.

## Official doc

https://code.claude.com/docs/en/sub-agents

## Examples

- A repository that matches the rationale above produces `EXT01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/skills

Checked against the official vendor documentation on 2026-12-24.
