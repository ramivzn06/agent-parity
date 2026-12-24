# MCP server

`agent-parity mcp` starts a read-only stdio MCP server. It does not write the repository.

Tools:

- `check_parity` — the same diagnosis as the default command
- `explain_context` — per-agent load order, token estimate, and ignore coverage
- `preview_fix` — safe symlink and `@AGENTS.md` diffs, without writing

Each tool returns structured JSON and a short markdown summary.

The server speaks MCP JSON-RPC over stdio. It does not depend on `@modelcontextprotocol/sdk`.

## Claude Code

Project file `.mcp.json`:

```json
{
  "mcpServers": {
    "agent-parity": {
      "command": "npx",
      "args": ["-y", "agent-parity", "mcp"]
    }
  }
}
```

Or: `claude mcp add --scope project agent-parity -- npx -y agent-parity mcp`

Docs: https://code.claude.com/docs/en/mcp

## Cursor

Project file `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "agent-parity": {
      "command": "npx",
      "args": ["-y", "agent-parity", "mcp"]
    }
  }
}
```

Docs: https://cursor.com/docs/mcp

## Codex

```bash
codex mcp add agent-parity -- npx -y agent-parity mcp
```

Project config, trusted projects only, lives in `.codex/config.toml`:

```toml
[mcp_servers.agent-parity]
command = "npx"
args = ["-y", "agent-parity", "mcp"]
```

Docs: https://learn.chatgpt.com/docs/extend/mcp

## Gemini CLI

```bash
gemini mcp add -s project agent-parity npx -y agent-parity mcp
```

Or add the server under `mcpServers` in `.gemini/settings.json`.

Docs: https://geminicli.com/docs/tools/mcp-server/

## VS Code

Current Copilot harness reads workspace-root `.mcp.json`, not `.vscode/mcp.json`. `.vscode/mcp.json` belongs to the deprecated Local harness.

```json
{
  "mcpServers": {
    "agent-parity": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "agent-parity", "mcp"]
    }
  }
}
```

Docs: https://code.visualstudio.com/docs/agents/reference/mcp-configuration
