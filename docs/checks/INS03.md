# INS03: Near-copy instruction files are not linked

Severity: warn

Near-copies drift as soon as one file is edited. Link them with @AGENTS.md or a symlink.

Official doc: https://code.claude.com/docs/en/memory

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
