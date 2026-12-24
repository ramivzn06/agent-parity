# RUL02: Plain markdown in .cursor/rules

Severity: warn

## Rationale

The Cursor Agents Window ignores a plain .md file in .cursor/rules. Use .mdc, or put shared instructions in AGENTS.md. Devin CLI still reads .cursor/rules/\*.md.

## Fix

Rename the file to .mdc and add frontmatter, or move the shared text into AGENTS.md. --fix does not rename rule files.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://cursor.com/docs/rules
