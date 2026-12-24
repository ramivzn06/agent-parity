# SKL05: Skills sit in a directory only some agents scan

Severity: warn

Some skill directories are read by only one agent. Other agents never see those skills unless the same skill is also in a directory they scan.

Official doc: https://cursor.com/docs/skills

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
