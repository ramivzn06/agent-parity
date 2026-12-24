# Reddit draft

Title: I checked 60 public repos for whether Claude Code, Codex, Cursor, and other agents load the same files

If a repo has both CLAUDE.md and AGENTS.md, the agents do not all read the same file. Claude Code reads CLAUDE.md. Codex and Cursor read AGENTS.md. Gemini CLI reads GEMINI.md by default. Skills are split the same way: Claude Code loads .claude/skills, Codex loads .agents/skills.

I wrote a read-only checker, agent-parity, that prints which of seven agents load which instructions, skills, rules, and MCP servers.

On 2026-12-24 I ran it on 60 public repositories that already ship agent config:

- 44 of 60 had at least one finding
- 16 had none
- 112 findings: 16 errors, 92 warnings, 4 info
- in a self-review, 112 were kept as real and 0 were marked false positives. That review was not independent
- every scan finished in under 1 second (median 132 ms, slowest 879 ms)

A concrete case from that set: ollama/ollama at 9ef7066. CLAUDE.md tells the reader to see AGENTS.md. That sentence does not make Claude Code load AGENTS.md. Separately, cmd/tui/chat/AGENTS.md is not loaded by Claude Code, because a CLAUDE.md exists above that directory.

The tool does not edit the repo unless you pass --fix, and --fix only adds a symlink or an @AGENTS.md import.

Source: https://github.com/ramivzn06/agent-parity
Try it with `npx agent-parity` (npm, v1.1.1). Happy to hear about layouts the checker gets wrong.
