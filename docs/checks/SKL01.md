# SKL01: Claude Code cannot see .agents/skills

Severity: error

## Rationale

Claude Code loads project skills from .claude/skills. A skill that exists only under .agents/skills is invisible to Claude Code.

## Fix

Add the same skill under .claude/skills, or symlink .claude/skills to ../.agents/skills when .claude/skills does not already exist. --fix can create that symlink for root skills.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/skills
