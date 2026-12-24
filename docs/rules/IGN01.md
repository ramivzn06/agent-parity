# IGN01

Date verified: 2026-12-24

This page is the provenance record for finding `IGN01`. The shorter check page is [docs/checks/IGN01.md](../checks/IGN01.md).

Severity: warn

## Rationale

One agent can exclude files while another agent in the same repository has no documented ignore coverage. The excluded files stay visible to the other agent.

Documented repository mechanisms used here:

- Cursor: `.cursorignore`. https://cursor.com/docs/context/ignore-files
- Gemini CLI: `.geminiignore`. https://geminicli.com/docs/cli/gemini-ignore/
- Gemini Code Assist: `.aiexclude`. https://docs.cloud.google.com/gemini/docs/codeassist/create-aiexclude-file
- Claude Code: `permissions.deny` `Read(...)` in `.claude/settings.json`. `.claudeignore` has no effect. https://code.claude.com/docs/en/permissions
- Devin Desktop: `.devinignore`. Standalone Devin CLI respects `.gitignore` only. https://docs.devin.ai/cli/extensibility/configuration

Codex, Copilot, and OpenCode have no repository ignore file confirmed in the official docs checked for this release. Copilot content exclusion is a GitHub setting.

## Fix

Add the documented ignore mechanism for each agent that should hide the same files.

## Official doc

https://code.claude.com/docs/en/permissions

## Examples

- A repository that matches the rationale above produces `IGN01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://cursor.com/docs/context/ignore-files

Checked against the official vendor documentation on 2026-12-24.
