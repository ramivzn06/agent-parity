# SKL09: Skill uses fields outside the Agent Skills spec

Severity: info

## Rationale

The spec defines `name`, `description`, `license`, `compatibility`, `metadata`, and `allowed-tools`. Claude Code also documents fields such as `disable-model-invocation`, `user-invocable`, and `when_to_use`. Other agents ignore fields they do not document.

## Fix

Keep vendor-only fields only when every agent that loads the skill documents them. Shared skills should stay within the spec fields.

## Official doc

https://agentskills.io/specification
