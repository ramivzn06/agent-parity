# SKL02: Codex and Gemini CLI cannot see .claude/skills

Severity: warn

Codex loads .agents/skills. Gemini CLI loads .gemini/skills or .agents/skills. A skill that exists only under .claude/skills is invisible to both.

Official doc: https://learn.chatgpt.com/docs/build-skills

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
