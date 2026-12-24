# INS10: Copilot instructions are the only root instructions

Severity: warn

Copilot reads .github/copilot-instructions.md. The other agents in this report do not. Shared instructions belong in AGENTS.md.

Official doc: https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
