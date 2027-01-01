# Observe Claude Code startup

Run `agent-parity observe claude` with a trusted Claude Code installation on your PATH. Add `--json` to save a structured report. The optional command requires the local executable. The regular scanner does not.

The `instructions-v1` fixture uses a fresh temporary project with three files.

| File                     | Expected signal       |
| ------------------------ | --------------------- |
| CLAUDE.md                | Startup instruction   |
| AGENTS.md                | Imported by CLAUDE.md |
| .claude/rules/project.md | Unconditional rule    |

Claude Code runs with [`--init-only`](https://code.claude.com/docs/en/cli-reference) and project settings enabled. The [InstructionsLoaded hook](https://code.claude.com/docs/en/hooks#instructionsloaded) records the relative file name, project scope and reason. Events are sorted for comparison. Their display order does not indicate load order.

The probe gives the client a temporary home and configuration, restricts MCP configuration, disables nonessential traffic and redirects the API endpoint to loopback. It sends no prompt and supplies no API keys. Only whitelisted fixture events are saved. It discards client output and removes the temporary project afterwards. This process isolation is not an operating-system sandbox. Machine-wide policy and managed hooks may still apply. Use a disposable environment for strict isolation.

Exit 0 means every expected file produced an event. Exit 1 means partial evidence. Exit 2 means the probe was unavailable, including clients that emit no events. Missing evidence does not establish that the client skipped a file. The report describes startup on the fixture only. It cannot establish that a model followed an instruction, or that the same file would load in your repository.

On macOS, Claude Code 2.1.322 produced all three events, including `include` for AGENTS.md. Other versions, platforms and managed settings may differ.
