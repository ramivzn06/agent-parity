# SKL04: The same skill name has different contents

Severity: info

## Rationale

Two copies of the same skill name with different SKILL.md text means agents can follow different instructions for the same skill.

## Fix

Make the copies identical, or keep one copy and symlink the other directory. --fix does not merge skill text.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/skills
