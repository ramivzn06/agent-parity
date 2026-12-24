# INS01: CLAUDE.md and AGENTS.md diverge

Severity: error

Claude Code reads CLAUDE.md and does not also read AGENTS.md when a CLAUDE.md exists above, unless CLAUDE.md imports or links to it.

Official doc: https://code.claude.com/docs/en/memory

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
