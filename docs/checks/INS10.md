# INS10: Copilot instructions are the only root instructions

Severity: warn

## Rationale

Copilot reads .github/copilot-instructions.md. The other agents in this report do not. Shared instructions belong in AGENTS.md.

## Fix

Copy the shared instructions into AGENTS.md and keep Copilot-specific notes in the Copilot file. --fix does not copy instruction text.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions
