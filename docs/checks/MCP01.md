# MCP01: MCP server lists differ

Severity: warn

## Rationale

Each agent reads its own project MCP file. A server listed in only one of those files is available to only that agent. The check runs only when at least two client configs exist.

## Fix

Add the missing server to each client config the team uses, or remove the server that should not be shared. `--fix` does not edit MCP configs. `sync --mcp --from <agent>` can add missing servers from one client config. It copies command, args, and URL only.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/mcp
