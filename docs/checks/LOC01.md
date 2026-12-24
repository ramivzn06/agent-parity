# LOC01: A local override file is committed

Severity: warn

Local override files are meant to stay on one machine. A committed copy applies one person's settings to everyone who clones the repository.

Official doc: https://code.claude.com/docs/en/memory

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
