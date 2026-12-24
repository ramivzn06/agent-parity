# X thread draft

1. agent-parity is a read-only CLI. It reports which coding agents load which instructions, skills, rules, and MCP servers in a repository. https://github.com/ramivzn06/agent-parity

2. On 2026-12-24 it was run on 60 public repositories that ship agent config. 44 of those 60 had at least one finding. 16 had none.

3. The scan reported 112 findings: 16 errors, 92 warnings, and 4 info findings. In a self-review against the checkout, 112 were kept as true positives and 0 were marked false positives. That review was not independent.

4. Every one of those 60 scans finished in under 1 second. The median was 132 ms. The slowest was 879 ms, on oven-sh/bun.

5. One example: ollama/ollama at 9ef7066. CLAUDE.md says to see AGENTS.md. Claude Code does not load AGENTS.md from that sentence. The nested file cmd/tui/chat/AGENTS.md is hidden from Claude Code because a CLAUDE.md exists above it.

6. The default command only reads the repository. --fix can add a symlink or an @AGENTS.md import, and a second run does nothing further. Run it with `npx agent-parity` (npm, v1.1.1). Source: https://github.com/ramivzn06/agent-parity
