# COP02: Copilot path instructions are Copilot-only

Severity: info

## Rationale

Path-specific instructions in .github/instructions apply only to Copilot. They are not a substitute for AGENTS.md.

## Fix

Keep path-specific Copilot notes in .github/instructions. Put instructions every agent should see in AGENTS.md.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://docs.github.com/en/copilot/reference/custom-instructions-support
