# init and sync

`agent-parity init` and `agent-parity sync` set `AGENTS.md` up as the shared instruction file and wire the agents that do not load it by default. Both commands are dry-run by default. Pass `--write` to apply the plan.

```bash
npx agent-parity init
npx agent-parity init --write
npx agent-parity sync --mcp --from claude
npx agent-parity sync --write --mcp --from claude
```

## What init writes

- Creates `AGENTS.md` when it is missing. If `CLAUDE.md`, `GEMINI.md`, or `.github/copilot-instructions.md` already has the instructions, that text is copied into `AGENTS.md`.
- Writes `CLAUDE.md` with `@AGENTS.md` when Claude Code would otherwise miss the shared file. If `CLAUDE.md` already exists, the import is prepended. A stated `agent-specific` split is left alone. The official Claude Code docs recommend the import over a symlink when anyone clones on Windows. See https://code.claude.com/docs/en/memory
- Writes `GEMINI.md` with `@AGENTS.md`. Gemini CLI expands `@file.md` imports. See https://geminicli.com/docs/cli/gemini-md/
- Leaves Codex, Cursor, OpenCode, and Windsurf alone for instructions: those agents already read `AGENTS.md`.
- Symlinks `.claude/skills` to `.agents/skills`, or the reverse, when only one of those directories exists.

A second `--write` run makes no further change.

## MCP sync

`sync --mcp --from <agent>` adds servers that exist in the source agent's project MCP file and are missing from the other client files. Paths:

| Agent       | Project MCP file                   |
| ----------- | ---------------------------------- |
| Claude Code | `.mcp.json`                        |
| Codex       | `.codex/config.toml`               |
| Cursor      | `.cursor/mcp.json`                 |
| Copilot CLI | `.mcp.json` and `.github/mcp.json` |
| Gemini CLI  | `.gemini/settings.json`            |
| OpenCode    | `opencode.json` / `opencode.jsonc` |
| Windsurf    | `.devin/mcp_config.json`           |

Check the source command, arguments and URLs before syncing. Sync refuses detected credentials in those values. Detection is heuristic and can miss opaque tokens. The sync omits dedicated environment and header fields. Existing server names are skipped. With no additions, the command succeeds without running init.

The diagnostic accepts JSONC. Writing requires a strict JSON object. Merge comments or trailing commas manually. MCP writes reject linked targets and stage all changes before init. Each replacement is atomic. New files require hard-link support. A failure during the final writes can leave a partial update or empty directories. Review your working tree before retrying.

In `.claude/CLAUDE.md`, the import for the parent file is `@../AGENTS.md`. A standalone broken `@AGENTS.md` left by an earlier release can be repaired when the parent exists. Review ambiguous cases manually.
