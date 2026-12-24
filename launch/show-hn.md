# Show HN draft

Title: Show HN: agent-parity – which coding agents load the same repo instructions

agent-parity is a read-only CLI. It prints a matrix of what Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, and Windsurf load from a repository: instruction files, skills, rules, and MCP servers.

The agents do not share one discovery rule. Claude Code reads CLAUDE.md and, by default, reads AGENTS.md only when no CLAUDE.md exists above the working directory. Codex reads AGENTS.md and stops at a 32 KiB budget by default. Gemini CLI reads GEMINI.md unless context.fileName says otherwise. Cursor project rules live in .cursor/rules. Copilot reads .github/copilot-instructions.md and path instructions under .github/instructions.

I ran the 1.0.0 checker on 60 public repositories on 2026-12-24. 44 had at least one finding. The scan reported 112 findings. In a self-review against the checkout, 112 were kept as true positives and 0 were marked false positives. That review was not independent. All 60 scans finished in under 1 second. The median was 132 ms. The slowest was 879 ms.

The default command does not write files. --fix only applies a symlink or an @AGENTS.md import, and it is safe to run twice.

Source: https://github.com/ramivzn06/agent-parity
Install: `npx agent-parity` (npm package agent-parity, v1.1.1).
