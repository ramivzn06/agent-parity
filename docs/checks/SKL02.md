# SKL02: Codex and Gemini CLI cannot see .claude/skills

Severity: warn

## Rationale

Codex loads .agents/skills. Gemini CLI loads .gemini/skills or .agents/skills. A skill that exists only under .claude/skills is invisible to both. Cursor, Copilot, and OpenCode also read .claude/skills.

## Fix

Add the skill under .agents/skills, or symlink .agents/skills to ../.claude/skills when .agents/skills does not already exist. --fix can create that symlink when the skill is not plugin-only.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://learn.chatgpt.com/docs/build-skills
