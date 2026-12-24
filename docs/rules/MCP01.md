# MCP01

Date verified: 2026-12-24

This page is the provenance record for finding `MCP01`. The shorter check page is [docs/checks/MCP01.md](../checks/MCP01.md).

Severity: warn

## Rationale

Each agent reads its own project MCP file. A server listed in only one of those files is available to only that agent. The check runs only when at least two client configs exist.

## Fix

Add the missing server to each client config the team uses, or remove the server that should not be shared. `--fix` does not edit MCP configs. `sync --mcp --from <agent>` can add missing servers from one client config. It copies command, args, and URL only.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/mcp

## Examples

- A repository that matches the rationale above produces `MCP01`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

https://code.claude.com/docs/en/mcp

Checked against the official vendor documentation on 2026-12-24.
