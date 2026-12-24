# SKL08: Skill name does not match its folder

Severity: warn

## Rationale

The Agent Skills spec says `name` must match the parent directory name. A mismatch makes the skill hard to invoke and can hide it from agents that key discovery on the folder.

## Fix

Rename the folder or the `name` field so they match.

## Official doc

https://agentskills.io/specification
