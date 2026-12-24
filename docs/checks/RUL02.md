# RUL02: Plain markdown in .cursor/rules

Severity: warn

The Cursor Agents Window ignores a plain .md file in .cursor/rules. Use .mdc, or put shared instructions in AGENTS.md. Devin CLI still reads .cursor/rules/*.md.

Official doc: https://cursor.com/docs/rules

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
