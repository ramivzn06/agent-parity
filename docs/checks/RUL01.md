# RUL01: Legacy .cursorrules

Severity: warn

.cursorrules is the legacy Cursor rules file. Current Cursor project rules live in .cursor/rules as .mdc files. Other agents do not load .cursorrules.

Official doc: https://cursor.com/docs/rules

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
