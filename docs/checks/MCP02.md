# MCP02: MCP server command or URL differs

Severity: warn

## Rationale

Two client configs can list the same MCP server name and still start a different command or URL. Each agent then talks to a different server. The check compares only public fields: command, args, and URL. Environment variables and headers are ignored, and they are never printed.

## Fix

Point every client config at the same command or URL for that server name. `agent-parity sync --mcp --from <agent>` can add a missing server using those public fields. It does not copy `env`, `headers`, or other secret-bearing keys, and it does not overwrite a server that already exists.

The default command is read-only.

## Official doc

https://code.claude.com/docs/en/mcp
