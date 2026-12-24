# INS09: Root GEMINI.md and no AGENTS.md

Severity: warn

Gemini CLI reads GEMINI.md by default. Claude Code, Codex, Cursor, OpenCode, and Windsurf do not. Copilot can read a root GEMINI.md on agent surfaces.

Official doc: https://geminicli.com/docs/cli/gemini-md/

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
