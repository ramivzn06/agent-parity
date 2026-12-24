# MCP01: MCP server lists differ

Severity: warn

Each agent reads its own project MCP file. A server listed in only one of those files is available to only that agent.

Official doc: https://code.claude.com/docs/en/mcp

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
