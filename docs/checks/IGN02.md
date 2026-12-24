# IGN02: Sensitive ignore pattern is not shared

Severity: warn

## Rationale

A sensitive pattern such as `.env*`, `*.pem`, or `secrets/**` can be excluded for one agent and left visible to another agent that also has ignore coverage.

## Fix

Copy the sensitive patterns into every ignore mechanism the repository uses.

## Official doc

https://code.claude.com/docs/en/permissions
