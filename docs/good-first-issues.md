# Good first issues

These are open gaps in the current checker. None of them is a claim about users or adoption.

- Cover `config.ts` with tests for `agent-parity.config.json`, including an invalid `failOn` value.
- Add a test that `--agents` limits both the matrix and the findings.
- Document the Windows symlink caveat from the Claude Code memory docs: a committed symlink can check out as a plain text file unless `core.symlinks` is enabled. The safer shared form on Windows is `@AGENTS.md`.
- Teach the OpenCode MCP reader the current `mcp.servers` shape if a fixture shows the flat map is no longer enough. Keep the existing flat-map fixture.
- Add a fixture where Gemini CLI loads `AGENTS.md` because `.gemini/settings.json` sets `context.fileName`.
- Preserve JSONC comments when `sync --mcp` rewrites `.gemini/settings.json` or `opencode.jsonc`.

Read [CONTRIBUTING.md](../CONTRIBUTING.md) before changing a loading rule. Prefer a missed edge case over a false positive.
