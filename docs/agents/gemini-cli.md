# Gemini CLI

Checked against the official docs on 2026-12-24.

## Instructions

The default context file is `GEMINI.md`. `AGENTS.md` loads only when `context.fileName` in settings lists it. `@file.md` imports are expanded.

Gemini CLI loads workspace `GEMINI.md` files from the working directory and parent directories at startup. Nested `GEMINI.md` files below the working directory load just in time, when a tool accesses that directory. See https://geminicli.com/docs/cli/gemini-md/.

## Skills

Workspace skills load from `.gemini/skills` or the `.agents/skills` alias.

## MCP

Project MCP servers use `mcpServers` in `.gemini/settings.json`. Settings strings expand `$VAR`, `${VAR}`, and `${VAR:-default}`. See https://geminicli.com/docs/reference/configuration.

## Ignore

Gemini CLI reads `.geminiignore`. https://geminicli.com/docs/cli/gemini-ignore/

`.aiexclude` is documented for Gemini Code Assist, not as the Gemini CLI ignore file. https://docs.cloud.google.com/gemini/docs/codeassist/create-aiexclude-file

## Official docs

- https://geminicli.com/docs/cli/gemini-md/
- https://geminicli.com/docs/cli/using-agent-skills/
- https://geminicli.com/docs/reference/configuration
