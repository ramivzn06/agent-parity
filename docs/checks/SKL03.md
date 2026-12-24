# SKL03: Skills sit in a nonstandard directory

Severity: warn

## Rationale

Skills outside the directories an agent scans are not loaded unless the instruction files point at them.

## Fix

Move the skill into a directory the agents scan, or cite the skill path in the instruction files. --fix does not move skill folders.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/skills
