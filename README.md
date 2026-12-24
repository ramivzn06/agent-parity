<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg">
    <img src="docs/brand/logo-light.svg" alt="agent-parity" width="360">
  </picture>
</p>

# agent-parity

Claude Code, Codex, Cursor, Copilot, Gemini CLI, OpenCode, and Windsurf do not load the same files.
agent-parity prints which of those agents see which instructions, skills, rules, and MCP servers in a repository.
The default command only reads the repository.

[![CI](https://github.com/ramivzn06/agent-parity/actions/workflows/ci.yml/badge.svg)](https://github.com/ramivzn06/agent-parity/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/ramivzn06/agent-parity)](https://github.com/ramivzn06/agent-parity/blob/main/LICENSE)
[![npm version](https://img.shields.io/npm/v/agent-parity)](https://www.npmjs.com/package/agent-parity)
[![npm downloads](https://img.shields.io/npm/dm/agent-parity)](https://www.npmjs.com/package/agent-parity)

Source: [github.com/ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity). Package: [npmjs.com/package/agent-parity](https://www.npmjs.com/package/agent-parity).

![agent-parity run on ollama/ollama at 9ef7066](docs/demo.svg)

## Quick start

Node.js 20 or newer. Nothing to configure.

```bash
npx agent-parity ./path/to/repo
```

To add it to a project instead:

```bash
npm i -D agent-parity
npx agent-parity
```

```bash
npx agent-parity --json
npx agent-parity --sarif
npx agent-parity --badge
npx agent-parity explain packages/cli
npx agent-parity --fix --dry-run
npx agent-parity init
npx agent-parity sync --mcp --from claude
npx agent-parity mcp
```

`--fix` applies safe symlinks and `@AGENTS.md` imports after confirmation. A second `--fix` run makes no further change. `--fix --dry-run` prints the diffs and writes nothing.

`init` and `sync` are dry-run by default. `--write` creates `AGENTS.md` when it is missing and adds `@AGENTS.md` to `CLAUDE.md` and `GEMINI.md`. `sync --mcp --from claude` adds missing MCP servers from Claude Code's `.mcp.json`. It copies command, args, and URL only. See [docs/init.md](docs/init.md).

Paths may use Windows or POSIX separators. Reported paths use `/`.

Exit code `1` means at least one error. Change that with `--fail-on warn` or `--fail-on none`.

## Example output

Real run on [ollama/ollama](https://github.com/ollama/ollama) at `9ef7066`:

```
agent-parity · ollama @ 9ef7066

                 Instructions           Skills   MCP
Claude Code      ✓ CLAUDE.md            –        –
Codex            ✓ AGENTS.md            –        –
Cursor           ✓ AGENTS.md            –        –
GitHub Copilot   ✓ AGENTS.md            –        –
Gemini CLI       ✗ none                 –        –
OpenCode         ✓ AGENTS.md            –        –
Windsurf         ✓ AGENTS.md, CLAUDE.md –        –

✗ INS02  CLAUDE.md points at AGENTS.md in prose. Claude Code does not load AGENTS.md from a plain reference; use @AGENTS.md or a symlink.
         CLAUDE.md
         A sentence that mentions AGENTS.md is not an import. Claude Code expands @AGENTS.md, and a symlink makes both names the same file.
         docs: https://code.claude.com/docs/en/memory
         fix: add @AGENTS.md to CLAUDE.md   (--fix --dry-run to preview)
! INS04  cmd/tui/chat/AGENTS.md has no CLAUDE.md beside it, and a CLAUDE.md exists above. Claude Code reads a nested AGENTS.md only when that directory has no CLAUDE.md of its own and, by default, only when no CLAUDE.md exists above.
         cmd/tui/chat/AGENTS.md
         By default Claude Code reads a nested AGENTS.md only when no CLAUDE.md, .claude/CLAUDE.md, or CLAUDE.local.md exists in that directory or above it.
         docs: https://code.claude.com/docs/en/memory
         fix: add @AGENTS.md to cmd/tui/chat/CLAUDE.md   (--fix --dry-run to preview)

Score 75/100 · 1 error · 1 warning
```

`CLAUDE.md` says to see `AGENTS.md`. Claude Code does not treat that sentence as an import. Gemini CLI shows no instructions because its default context file is `GEMINI.md`.

## Supported agents

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/agent-logos/row-dark.svg">
    <img src="docs/brand/agent-logos/row-light.svg" alt="Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, Windsurf" width="700">
  </picture>
</p>

Home-directory config is out of scope. Loading rules and official links are in [docs/agents.md](docs/agents.md). Rules were checked against the official docs on 2026-12-24.

| Agent          | Instructions                                                                                                                                                                                               | Skills                                                                                                                     | Project MCP                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Claude Code    | `CLAUDE.md` or `.claude/CLAUDE.md`. `CLAUDE.local.md` also counts. By default, `AGENTS.md` and `.claude/AGENTS.md` load only when no Claude file exists in the working directory or above. `.claude/rules` | `.claude/skills`                                                                                                           | `.mcp.json`                                                  |
| Codex          | `AGENTS.override.md`, then `AGENTS.md`, from the git root to the working directory. Empty files are skipped. Default budget 32 KiB                                                                         | `.agents/skills`, including grouping directories                                                                           | `[mcp_servers]` in `.codex/config.toml`                      |
| Cursor         | `AGENTS.md`. Project rules in `.cursor/rules/*.mdc`. Plain `.md` in that folder is ignored by the Agents Window. `.cursorrules` is legacy                                                                  | `.agents/skills`, `.cursor/skills`, `.claude/skills`, `.codex/skills`                                                      | `.cursor/mcp.json`                                           |
| GitHub Copilot | `.github/copilot-instructions.md`, `.github/instructions/**/*.instructions.md` with `applyTo`, `AGENTS.md`, and root `CLAUDE.md` or `GEMINI.md` on agent surfaces                                          | `.github/skills`, `.claude/skills`, `.agents/skills`                                                                       | Copilot CLI: `.mcp.json` and `.github/mcp.json`              |
| Gemini CLI     | `GEMINI.md` by default. `AGENTS.md` only when `context.fileName` lists it                                                                                                                                  | `.gemini/skills` or `.agents/skills`                                                                                       | `mcpServers` in `.gemini/settings.json`                      |
| OpenCode       | `AGENTS.md`. `CLAUDE.md` is the fallback in a directory with no `AGENTS.md`                                                                                                                                | `.opencode/skills`, `.claude/skills`, `.agents/skills`                                                                     | `opencode.json` / `opencode.jsonc`                           |
| Windsurf       | `AGENTS.md`, `AGENTS.local.md`, `AGENT.md`, `CLAUDE.md`, `.windsurfrules`, `.devin/rules`, legacy `.windsurf/rules`. Cursor and Claude config are imported by default                                      | `.devin/skills`, `.windsurf/skills`, `.agents/skills`, plus `.claude/skills`, `.github/skills`, `.codex/skills` by default | `.devin/mcp_config.json`. Legacy `.windsurf/mcp_config.json` |

## Checks

Each check has a page with the rationale and the fix. See [docs/checks.md](docs/checks.md).

| ID    | What it means                                                               | Severity |
| ----- | --------------------------------------------------------------------------- | -------- |
| INS01 | `CLAUDE.md` and `AGENTS.md` diverge, with no symlink or `@AGENTS.md` import | error    |
| INS02 | A Claude instruction file points at `AGENTS.md` in prose only               | error    |
| INS03 | Identical or near-copy instruction files that are not linked                | warn     |
| INS04 | Nested `AGENTS.md` hidden because a `CLAUDE.md` exists above                | warn     |
| INS05 | Nested `CLAUDE.md` with no `AGENTS.md` beside it                            | warn     |
| INS06 | Broken `@` import, broken symlink, or unreadable instruction file           | error    |
| INS07 | `AGENTS.md` chain over Codex's budget, 32 KiB by default                    | warn     |
| INS08 | Root `CLAUDE.md` and no `AGENTS.md`                                         | warn     |
| INS09 | Root `GEMINI.md` and no `AGENTS.md`                                         | warn     |
| INS10 | `.github/copilot-instructions.md` is the only root instruction file         | warn     |
| INS11 | Instruction file cites a missing path or package script                     | warn     |
| INS12 | Loaded instruction context is over the token budget                         | warn     |
| SKL01 | A skill name in `.agents/skills` that Claude Code cannot load               | error    |
| SKL02 | A skill name Claude Code can load that Codex cannot                         | warn     |
| SKL03 | Skills in a nonstandard folder and not cited in the instructions            | warn     |
| SKL04 | The same skill name with different `SKILL.md` content                       | info     |
| SKL05 | Skills in a tool directory that some agents do not scan                     | warn     |
| MCP01 | Two or more client MCP configs whose server names differ                    | warn     |
| MCP02 | The same MCP server name uses a different command or URL                    | warn     |
| MCP03 | An MCP config contains a hardcoded secret                                   | error    |
| MCP04 | An MCP config uses interpolation the client does not document               | warn     |
| IGN01 | One agent excludes files and another has no ignore coverage                 | warn     |
| IGN02 | A sensitive ignore pattern is missing for another agent                     | warn     |
| LOC01 | Committed local files (`CLAUDE.local.md`, `settings.local.json`)            | warn     |
| RUL01 | Legacy `.cursorrules`                                                       | warn     |
| RUL02 | Plain `.md` files in `.cursor/rules`                                        | warn     |
| RUL03 | Always-on Cursor rules and no `AGENTS.md`                                   | warn     |
| COP01 | Copilot path instructions with no `applyTo`                                 | warn     |
| COP02 | Copilot path instructions, which only Copilot loads                         | info     |
| WIN01 | Windsurf or Devin rule files                                                | warn     |
| CLR01 | Always-on `.claude/rules`                                                   | info     |
| SKL06 | Skill `name` is missing or invalid                                          | warn     |
| SKL07 | Skill `description` is missing or longer than 1024 characters               | warn     |
| SKL08 | Skill `name` does not match its folder                                      | warn     |
| SKL09 | Skill frontmatter uses a field outside the Agent Skills spec                | info     |
| EXT01 | A command, subagent, hook, or prompt file is loaded by only one agent       | info     |

A stated decision to keep agent files different (`agent-specific`, `preserve … difference`) leaves the split alone. Symlinks, `@AGENTS.md` imports, and explicit path citations count as linked.

## Why teams use it

- `agent-parity why CLAUDE.md --agent claude` answers whether that agent loads the file, with the rule, the official doc, and the fix.
- Every finding code has a provenance page under `docs/rules/`, and JSON plus SARIF include `helpUri`.
- A baseline file lets CI fail only on new findings. `--changed` limits the report to files changed versus a git ref.
- The default command stays read-only, has no runtime dependencies, and accepts Windows or POSIX paths.
- `import { check, explain } from "agent-parity"` returns the same report the CLI prints.

## Why this exists

A repository can look consistent to the person who wrote `AGENTS.md` and still hide those instructions, or a skill folder, from one of the agents the team uses. agent-parity answers which agents load which files. It does not judge whether the instructions are true.

| Approach                  | What it answers                                                                   | What it does not answer                                                                                              |
| ------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Reading `AGENTS.md`       | What the shared file says                                                         | Whether Claude Code, Gemini CLI, or Codex actually load that file, the nested files, the skills, and the MCP servers |
| A generator such as Ruler | How to write one config out to many agents                                        | Whether an existing repository, which never adopted the generator, is already consistent                             |
| An instruction linter     | Whether a context file is well formed, or still matches the code                  | A per-agent map of instructions, skills, rules, and MCP servers                                                      |
| agent-parity              | Which of the seven agents load which instructions, skills, rules, and MCP servers | Whether the instructions are true, or whether the code matches them                                                  |

## Self-review

On 2026-12-24, agent-parity 1.0.0 was run on 60 public repositories that ship agent config. That review was done by the author of the checker. It is not an independent audit.

- 44 of 60 repositories had at least one finding. 16 had none.
- 112 findings: 16 errors, 92 warnings, 4 info.
- After that self-review, 112 findings were kept as true positives and 0 were marked false positives.
- Every scan finished in under 1 second. The median was 132 ms. The slowest was oven-sh/bun at 879 ms.

The repository list and the review notes are in [docs/validation.md](docs/validation.md).

## GitHub Action

The action lives in [ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity). Usage, SARIF upload, and permissions are in [docs/github-action.md](docs/github-action.md).

```yaml
name: agent-parity
on:
  pull_request:
permissions:
  contents: read
  security-events: write
  pull-requests: write
jobs:
  parity:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ramivzn06/agent-parity@v1
        with:
          fail-on: error
          sarif-file: agent-parity.sarif
          upload-sarif: "true"
          comment-pr: "true"
```

`@v1` follows the latest v1 release. Until the first release is published, pin a full commit sha of `main` instead.

## Pre-commit

Run the check before each commit with [pre-commit](https://pre-commit.com/), Lefthook, or Husky. See [docs/pre-commit.md](docs/pre-commit.md).

```yaml
repos:
  - repo: https://github.com/ramivzn06/agent-parity
    rev: 1da4feebcabe78ac13f00d29f9a246d2fbe426f3 # commit on main; there is no release tag yet
    hooks:
      - id: agent-parity
```

## CLI

```
agent-parity [path]
agent-parity explain <dir>
agent-parity init [path] [--write]
agent-parity sync [path] [--write] [--mcp --from <agent>]
agent-parity mcp [path]
agent-parity why <path> [--agent <id>]
agent-parity rules [CODE]
```

| Option                                                          | Meaning                                                                          |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `--json`                                                        | Machine-readable report, including the explanation and docs URL                  |
| `--sarif`                                                       | SARIF 2.1.0 for GitHub code scanning                                             |
| `--badge`                                                       | Markdown badge snippet for the current score                                     |
| `--matrix`                                                      | Same as `explain .`                                                              |
| `init` / `sync`                                                 | Plan an `AGENTS.md` source of truth. Dry-run unless `--write`                    |
| `sync --mcp --from <agent>`                                     | Add missing MCP servers from one client. Never copies secrets                    |
| `mcp`                                                           | Read-only stdio MCP server. See [docs/mcp-server.md](docs/mcp-server.md)         |
| `--fix --dry-run`                                               | Print safe diffs                                                                 |
| `--fix`                                                         | Apply safe links and imports after confirmation (`--yes` skips the prompt)       |
| `--agents claude,codex,cursor,copilot,gemini,opencode,windsurf` | Limit the matrix and findings                                                    |
| `--fail-on error\|warn\|none`                                   | Exit code threshold. Default `error`                                             |
| `--ignore <glob>`                                               | Drop findings whose file matches. Repeatable                                     |
| `--changed [ref]`                                               | Keep findings for files changed versus a git ref                                 |
| `--update-baseline`                                             | Write `.agent-parity-baseline.json`. Later runs hide those findings              |
| `--github` / `--junit` / `--markdown`                           | Extra reporters                                                                  |
| `--no-color`                                                    | Disable colour. Colour is also off when stdout is not a TTY or `NO_COLOR` is set |

Score starts at 100, minus 20 per error, 5 per warning (warning penalty capped at 40), and 1 per info finding (capped at 5). `--json` includes `schemaVersion`, `version`, `root`, `label`, `summary`, `helpUri`, and each finding's fix path. The schema is `schema/report.schema.json`.

Config lives in `agent-parity.config.json` or the `agent-parity` key in `package.json`: `agents`, `failOn`, `ignore`, `severity`, and `instructionTokenBudget`. An inline comment `agent-parity-disable INS02` suppresses that code in the file.

An invalid `agent-parity.config.json` exits 2. Unknown `--agents` values also exit 2.

## FAQ

**Does the default command change my repository?**
No. `--fix`, `init --write`, and `sync --write` are the commands that write.

**Why does Gemini CLI show no instructions when the repo has `AGENTS.md`?**
Gemini CLI reads `GEMINI.md` unless `context.fileName` lists another name. See [docs/agents/gemini-cli.md](docs/agents/gemini-cli.md).

**Why does Claude Code ignore `AGENTS.md` when `CLAUDE.md` exists?**
By default Claude Code reads `AGENTS.md` only when no `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md` exists in the working directory or above it. An `@AGENTS.md` import includes the file. See [docs/checks/INS02.md](docs/checks/INS02.md).

**Can I keep agent files different on purpose?**
Yes. A stated decision such as `agent-specific` leaves that split alone.

**Is `npx agent-parity` available?**
Yes. `agent-parity` is published on npm, and `npx agent-parity` runs it without installing.

**Where do I report a false positive?**
Open a false-positive issue and include the finding id, the file, and the loading rule that makes the finding wrong.

## Development

```bash
npm test
npm run lint
npm run format:check
npm run test:coverage
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/good-first-issues.md](docs/good-first-issues.md).

## License

MIT
