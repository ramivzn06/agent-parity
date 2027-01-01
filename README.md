<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg">
    <img src="docs/brand/logo-light.svg" alt="agent-parity" width="360">
  </picture>
</p>

# agent-parity

**Same repo. Different AI agents. Different rules.**

Point agent-parity at your repo. See which instructions, skills and MCP servers each coding agent can find, and how to fix a missing import.

```bash
npx --yes agent-parity compare claude codex
```

```text
Claude Code skips AGENTS.md because CLAUDE.md is present.
To share the rules, review CLAUDE.md and import @AGENTS.md.

Instructions
  Claude Code only: CLAUDE.md
  Codex only: AGENTS.md
```

This example comes from `npx --yes agent-parity --demo`. Try it anywhere. It reads a bundled example and leaves your files alone.

Node.js 20+ · Zero runtime dependencies · No API key · No model calls

[![CI](https://github.com/ramivzn06/agent-parity/actions/workflows/ci.yml/badge.svg)](https://github.com/ramivzn06/agent-parity/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/ramivzn06/agent-parity)](https://github.com/ramivzn06/agent-parity/blob/main/LICENSE)
[![npm version](https://img.shields.io/npm/v/agent-parity)](https://www.npmjs.com/package/agent-parity)
[![npm downloads](https://img.shields.io/npm/dm/agent-parity)](https://www.npmjs.com/package/agent-parity)

## Test your agent instructions like code

Will Claude Code and Codex both find AGENTS.md when editing your login page? In the local 2.1 build, choose a real file and run this from your project root.

```bash
agent-parity verify --init src/auth/login.ts
```

This creates `agent-parity.tests.json` once and runs the checks immediately. A failure is useful. Run `agent-parity doctor` to preview repairs, then `agent-parity verify` to check again. Commit the test file to repeat these checks on every pull request.

To keep a Cursor rule confined to application code, edit the suite like this.

```json
{
  "tests": [
    { "file": "src/auth/login.ts", "agents": ["claude", "codex"], "require": ["AGENTS.md"] },
    { "file": "src/auth/login.ts", "agents": ["cursor"], "require": [".cursor/rules/auth.mdc"] },
    { "file": "docs/intro.md", "agents": ["cursor"], "forbid": [".cursor/rules/auth.mdc"] }
  ]
}
```

Choose existing files and exact project-relative instruction or rule paths. Change the defaults with `--init src/app.ts --agents cursor --require .cursor/rules/auth.mdc`. Use `verify --json` for all results. Exit 0 means all checks passed, 1 means missing, forbidden or uncertain visibility, and 2 means invalid input or an execution error. An unavailable forbidden source counts as uncertain to catch typos. Checks estimate selection from project files. They cannot prove that a live agent followed a rule.

## Follow one file from diagnosis to repair

With the local build installed, run these from your project root. Replace the example file with one of yours.

```bash
agent-parity trace src/auth/login.ts --explain
agent-parity doctor
agent-parity doctor --write
agent-parity --html=review.html --base HEAD --fail-on none
```

Trace explains the likely sources for a saved file. A question mark means the client or scope can change the result. Doctor previews edits, asks before applying them and checks the result. Conflicts stay advisory. Open review.html locally to filter by agent and inspect changes since HEAD. Omit --base HEAD outside Git. Reports include paths and findings. Review them before sharing.

- Preview restoration with `agent-parity undo --dry-run`, then run `agent-parity undo`. It restores the last doctor backup for this path and refuses to overwrite subsequent edits. Backups under `~/.agent-parity/undo` can contain private text. Other commands do not make these backups.
- Run `agent-parity context` to estimate tokens from UTF-8 bytes divided by four and see repeated passages. Conditional rules and chat history are excluded.
- Run `agent-parity diff origin/main HEAD --fail-on warn` to check two commits. Omit HEAD to compare the working tree. See [CI setup](docs/github-action.md).
- [Inspect a saved file in VS Code](vscode/README.md) and preview fixes without applying edits.

## Quick start

From your repository root, scan all supported tools or compare two in a package.

```bash
npx agent-parity
npx agent-parity compare cursor codex packages/api
npx agent-parity --fix --dry-run
```

The preview shows the exact changes before you decide whether to run `--fix`. Review the target of every import. To install locally, run `npm i -D agent-parity`.

The scan estimates file visibility from project configuration. It cannot tell whether a model followed a rule. The comparison groups instructions by file target, separates conditional rules and compares skills and MCP servers by name. Use `--json` for the load traces. A successful comparison exits 0 even when the agents differ. For a CI threshold use the default scan.

| What you want to check                 | Command after installation                  |
| -------------------------------------- | ------------------------------------------- |
| Is Claude reading this file?           | `agent-parity why AGENTS.md --agent claude` |
| Which instructions apply in a package? | `agent-parity explain packages/api`         |
| What would the tool change?            | `agent-parity --fix --dry-run`              |
| Should CI block this change?           | `agent-parity --fail-on error --json`       |

### Catch opposite instructions

Two agents can read different instructions about the same tool. Find both lines before deciding which to keep.

```bash
npx agent-parity --conflicts
```

If AGENTS.md says “Always use pnpm.” and CLAUDE.md says “Never use pnpm.”, [CON01](docs/checks/CON01.md) points to both lines. CON02–CON07 also cover runtime versions, test commands, formatters, branches, file edits and pre-commit validation. Use `--semantic` to include selected English and French paraphrases. This experimental mode uses local patterns and can miss or misinterpret context. It never changes your score or exit status. Check the scope before editing either file.

`explain packages/api --agents copilot` now separates Copilot CLI servers from the project inventory and shows which config supplied each name. The read-only CLI view does not change sync destinations.

Before using `sync --mcp --from claude --write`, review the preview without `--write`. JSON with comments or trailing commas requires a manual merge. Changes across multiple files are not transactional. See [init and sync](docs/init.md).

## Example output

![agent-parity run on ollama/ollama at 9ef7066](docs/demo.svg)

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
| CON01 | Opposite package manager instructions with `--conflicts` (experimental)     | info     |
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
jobs:
  parity:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ramivzn06/agent-parity@v1
        with:
          fail-on: error
```

`@v1` follows the latest v1 release. Pin a full release commit SHA for reproducible builds.

## Pre-commit

Run the check before each commit with [pre-commit](https://pre-commit.com/), Lefthook, or Husky. See [docs/pre-commit.md](docs/pre-commit.md).

```yaml
repos:
  - repo: https://github.com/ramivzn06/agent-parity
    rev: 6e1c0061cff83d83461a778c5bcb622c2b00ac8c # v1.3.0
    hooks:
      - id: agent-parity
```

## CLI

```
agent-parity [path]
agent-parity --demo
agent-parity compare <left> <right> [directory] [--json]
agent-parity explain <dir>
agent-parity init [path] [--write]
agent-parity sync [path] [--write] [--mcp --from <agent>]
agent-parity mcp [path]
agent-parity why <path> [--agent <id>]
agent-parity rules [CODE]
```

| Option                                                          | Meaning                                                                              |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `--conflicts`                                                   | Experimental advisory checks CON01–CON07                                             |
| `--json`                                                        | Machine-readable report, including the explanation and docs URL                      |
| `--sarif`                                                       | SARIF 2.1.0 for GitHub code scanning                                                 |
| `--badge`                                                       | Markdown badge snippet for the current score                                         |
| `--matrix`                                                      | Same as `explain .`                                                                  |
| `init` / `sync`                                                 | Plan an `AGENTS.md` source of truth. Dry-run unless `--write`                        |
| `sync --mcp --from <agent>`                                     | Add missing MCP servers from one client. Review command, args and URL before writing |
| `mcp`                                                           | Read-only stdio MCP server. See [docs/mcp-server.md](docs/mcp-server.md)             |
| `--fix --dry-run`                                               | Print safe diffs                                                                     |
| `--fix`                                                         | Apply safe links and imports after confirmation (`--yes` skips the prompt)           |
| `--agents claude,codex,cursor,copilot,gemini,opencode,windsurf` | Limit the matrix and findings                                                        |
| `--fail-on error\|warn\|none`                                   | Exit code threshold. Default `error`                                                 |
| `--ignore <glob>`                                               | Drop findings whose file matches. Repeatable                                         |
| `--changed [ref]`                                               | Keep findings for files changed versus a git ref                                     |
| `--update-baseline`                                             | Write `.agent-parity-baseline.json`. Later runs hide those findings                  |
| `--github` / `--junit` / `--markdown`                           | Extra reporters                                                                      |
| `--no-color`                                                    | Disable colour. Colour is also off when stdout is not a TTY or `NO_COLOR` is set     |

CON01 is excluded from scoring. Score starts at 100, minus 20 per error, 5 per warning (warning penalty capped at 40), and 1 per info finding (capped at 5). `--json` includes `schemaVersion`, `version`, `root`, `label`, `summary`, `helpUri`, and each finding's fix path. The schema is `schema/report.schema.json`.

Config lives in `agent-parity.config.json` or the `agent-parity` key in `package.json`: `agents`, `failOn`, `ignore`, `severity`, and `instructionTokenBudget`. An inline comment `agent-parity-disable INS02` suppresses that code in the file.

An invalid `agent-parity.config.json` exits 2. Unknown `--agents` values also exit 2.

## FAQ

**Does the default command change my repository?**
No. `--update-baseline`, `--fix-mcp --yes`, `--fix`, `init --write`, and `sync --write` are the commands that write.

**Why does Gemini CLI show no instructions when the repo has `AGENTS.md`?**
Gemini CLI reads `GEMINI.md` unless `context.fileName` lists another name. See [docs/agents/gemini-cli.md](docs/agents/gemini-cli.md).

**Why does Claude Code ignore `AGENTS.md` when `CLAUDE.md` exists?**
By default Claude Code reads `AGENTS.md` only when no `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md` exists in the working directory or above it. An `@AGENTS.md` import includes the file. See [docs/checks/INS02.md](docs/checks/INS02.md).

**Can I keep agent files different on purpose?**
Yes. A stated decision such as `agent-specific` leaves that split alone.

**Is `npx agent-parity` available?**
Yes. `agent-parity` is published on npm, and `npx agent-parity` can cache it without adding a project dependency.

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
