# MCP04: Unsupported MCP interpolation

Severity: warn

## Rationale

Each client documents its own environment syntax. A reference the client does not expand is passed through as literal text, so the server starts without the secret or with the wrong value.

Verified syntax:

- Claude Code `.mcp.json`: `${VAR}` and `${VAR:-default}`. https://code.claude.com/docs/en/mcp
- Copilot CLI `.mcp.json` and `.github/mcp.json`: `${VAR}`. https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
- Cursor `.cursor/mcp.json`: `${env:NAME}` and workspace variables. https://cursor.com/docs/mcp
- Gemini CLI settings: `$VAR`, `${VAR}`, `${VAR:-default}`. https://geminicli.com/docs/reference/configuration
- OpenCode: `{env:NAME}`. https://opencode.ai/docs/mcp-servers/
- Devin CLI: `${env:VAR}`. https://docs.devin.ai/cli/extensibility/mcp/configuration
- Codex: no `${}` interpolation. Use `env_vars`, `bearer_token_env_var`, or `env_http_headers`. https://learn.chatgpt.com/docs/extend/mcp
- VS Code `.vscode/mcp.json`: `${env:NAME}` and `${input:...}` on the deprecated Local harness. https://code.visualstudio.com/docs/agents/reference/mcp-configuration

## Fix

Rewrite the reference in the syntax that client documents.

## Official doc

https://code.claude.com/docs/en/mcp
