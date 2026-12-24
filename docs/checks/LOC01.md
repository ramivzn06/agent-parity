# LOC01: A local override file is committed

Severity: warn

## Rationale

CLAUDE.local.md and settings.local.json are meant to stay on one machine. A committed copy applies one person's settings to everyone who clones the repository.

## Fix

Remove the file from git and add it to .gitignore. --fix does not delete files.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory
