# MCP03: Hardcoded MCP secret

Severity: error

## Rationale

A project MCP file can commit an API key, bearer token, or URL password. Anyone who clones the repository receives that secret. The check looks at env, headers, args, and URLs in every MCP config already scanned. It reports a masked value and never prints the secret.

Placeholders, empty values, and environment references such as `${VAR}`, `${env:VAR}`, and `{env:VAR}` are skipped.

## Fix

Replace the literal with the environment reference that client documents, and rotate the leaked value.

The default command is read-only.

## Official doc

https://code.claude.com/docs/en/mcp
