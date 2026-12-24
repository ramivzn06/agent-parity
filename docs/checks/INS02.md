# INS02: CLAUDE.md points at AGENTS.md in prose

Severity: error

A sentence that mentions AGENTS.md is not an import. Claude Code expands @AGENTS.md, and a symlink makes both names the same file.

Official doc: https://code.claude.com/docs/en/memory

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
