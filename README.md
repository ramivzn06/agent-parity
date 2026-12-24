# agent-parity

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js](https://img.shields.io/badge/node-%3E%3D20-blue.svg)
![npm](https://img.shields.io/badge/npm-not%20published-lightgrey.svg)
![version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![CI](https://github.com/ramivzn06/agent-parity/actions/workflows/ci.yml/badge.svg)

Read-only diagnosis of whether AI coding agents see the same instructions, skills, and MCP servers in a repository.

Source: [github.com/ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity). The npm package is not published.

Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, and Windsurf do not load the same files. A repository can look consistent to the person who wrote `AGENTS.md` and still hide those instructions, or a skill folder, from one of the agents the team actually uses.

## Validation

On 2026-12-24, agent-parity 1.0.0 was run on 60 public repositories that ship agent config. None of these 60 were in the earlier 20-repository check. The set includes monorepos and mixed languages.

- 44 of 60 repositories had at least one finding. 16 had none.
- 112 findings: 16 errors, 92 warnings, 4 info.
- Every finding was reviewed against the checkout. 112 were true positives. 0 were false positives.
- Every scan finished in under 1 second. The median was 132 ms. The slowest was oven-sh/bun at 879 ms.

The repository list and the review notes are in [docs/validation.md](https://github.com/ramivzn06/agent-parity/blob/main/docs/validation.md).

## Quick start

Node.js 20 or newer. Nothing to configure. The package is not published to npm. From a checkout of [github.com/ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity):

```bash
git clone https://github.com/ramivzn06/agent-parity.git
cd agent-parity
npm install
npm run build
node dist/cli.js
node dist/cli.js ./path/to/repo
node dist/cli.js --json
node dist/cli.js explain packages/cli
node dist/cli.js --fix --dry-run
```

The default command only reads the repository. `--fix` applies safe symlinks and `@AGENTS.md` imports after confirmation. A second `--fix` run makes no further change. `--fix --dry-run` prints the diffs and writes nothing.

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

`CLAUDE.md` says `See \`AGENTS.md\``. Claude Code does not treat that sentence as an import. Gemini CLI shows no instructions because its default context file is `GEMINI.md`.

## Checks

Each check has a docs page with the loading rule and the official link. See [docs/checks.md](https://github.com/ramivzn06/agent-parity/blob/main/docs/checks.md).

| ID | What it looks for | Severity |
| --- | --- | --- |
| INS01 | `CLAUDE.md` and `AGENTS.md` diverge, with no symlink or `@AGENTS.md` import | error |
| INS02 | A Claude instruction file points at `AGENTS.md` in prose only | error |
| INS03 | Near-copies that are not linked | warn |
| INS04 | Nested `AGENTS.md` hidden because a `CLAUDE.md` exists above | warn |
| INS05 | Nested `CLAUDE.md` with no `AGENTS.md` beside it | warn |
| INS06 | Broken `@` import or broken symlink | error |
| INS07 | `AGENTS.md` chain over Codex's budget, 32 KiB by default | warn |
| INS08 | Root `CLAUDE.md` and no `AGENTS.md` | warn |
| INS09 | Root `GEMINI.md` and no `AGENTS.md` | warn |
| INS10 | `.github/copilot-instructions.md` is the only root instruction file | warn |
| SKL01 | A skill name in `.agents/skills` that Claude Code cannot load | error |
| SKL02 | A skill name Claude Code can load that Codex cannot | warn |
| SKL03 | Skills in a nonstandard folder and not cited in the instructions | warn |
| SKL04 | The same skill name with different `SKILL.md` content | info |
| SKL05 | Skills in a tool directory that some agents do not scan | warn |
| MCP01 | Two or more client MCP configs whose server names differ | warn |
| LOC01 | Committed local files (`CLAUDE.local.md`, `settings.local.json`) | warn |
| RUL01 | Legacy `.cursorrules` | warn |
| RUL02 | Plain `.md` files in `.cursor/rules` | warn |
| RUL03 | Always-on Cursor rules and no `AGENTS.md` | warn |
| COP01 | Copilot path instructions with no `applyTo` | warn |
| COP02 | Copilot path instructions, which only Copilot loads | info |
| WIN01 | Windsurf or Devin rule files | warn |
| CLR01 | Always-on `.claude/rules` | info |

A stated decision to keep agent files different (`agent-specific`, `preserve … difference`) leaves the split alone. Symlinks, `@AGENTS.md` imports, and explicit path citations count as linked. A repository `skills/` directory is treated as published product skills. MCP drift is reported only when at least two client configs exist. A `.codex/config.toml` with no `mcp_servers` table is not treated as an MCP config.

## What each agent loads by default

Home-directory config is out of scope. Doc links are cited next to the rules in `src/profiles.ts`. Rules were checked against the official docs on 2026-12-24.

| Agent | Instructions | Skills | Project MCP |
| --- | --- | --- | --- |
| Claude Code | `CLAUDE.md` or `.claude/CLAUDE.md`. By default, `AGENTS.md` loads only when no `CLAUDE.md` exists in the working directory or above. `.claude/rules` | `.claude/skills` | `.mcp.json` |
| Codex | `AGENTS.override.md`, then `AGENTS.md`, from the git root to the working directory. Default budget 32 KiB | `.agents/skills` | `[mcp_servers]` in `.codex/config.toml` |
| Cursor | `AGENTS.md`. Project rules in `.cursor/rules/*.mdc`. Plain `.md` in that folder is ignored by the Agents Window. `.cursorrules` is legacy | `.agents/skills`, `.cursor/skills`, `.claude/skills`, `.codex/skills` | `.cursor/mcp.json` |
| GitHub Copilot | `.github/copilot-instructions.md`, `.github/instructions/**/*.instructions.md` with `applyTo`, `AGENTS.md`, and root `CLAUDE.md` or `GEMINI.md` on agent surfaces | `.github/skills`, `.claude/skills`, `.agents/skills` | Copilot CLI: `.mcp.json` and `.github/mcp.json` |
| Gemini CLI | `GEMINI.md` by default. `AGENTS.md` only when `context.fileName` lists it | `.gemini/skills` or `.agents/skills` | `mcpServers` in `.gemini/settings.json` |
| OpenCode | `AGENTS.md`. `CLAUDE.md` is the fallback in a directory with no `AGENTS.md` | `.opencode/skills`, `.claude/skills`, `.agents/skills` | `opencode.json` / `opencode.jsonc` |
| Windsurf | `AGENTS.md`, `CLAUDE.md`, `.windsurfrules`, `.devin/rules`, legacy `.windsurf/rules`. Cursor and Claude config are imported by default | `.devin/skills`, `.windsurf/skills`, `.agents/skills`, plus `.claude/skills`, `.github/skills`, `.codex/skills` by default | `.devin/mcp_config.json`. Legacy `.windsurf/mcp_config.json` |

## CLI

```
agent-parity [path]
agent-parity explain <dir>
```

| Option | Meaning |
| --- | --- |
| `--json` | Machine-readable report, including the explanation and docs URL |
| `--sarif` | SARIF 2.1.0 |
| `--fix --dry-run` | Print safe diffs |
| `--fix` | Apply safe links and imports after confirmation (`--yes` skips the prompt) |
| `--agents claude,codex,cursor,copilot,gemini,opencode,windsurf` | Limit the matrix and findings |
| `--fail-on error\|warn\|none` | Exit code threshold. Default `error` |
| `--ignore <glob>` | Drop findings whose file matches. Repeatable |
| `--no-color` | Disable colour. Colour is also off when stdout is not a TTY or `NO_COLOR` is set |

Score starts at 100, minus 20 per error, 5 per warning (warning penalty capped at 40), and 1 per info finding (capped at 5).

## GitHub Action

The action lives in [ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity). `action.yml` has a name, description, branding, and inputs.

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
      - uses: ramivzn06/agent-parity@main
        with:
          fail-on: error
          sarif-file: agent-parity.sarif
          upload-sarif: "false"
```

The action prints a pull request annotation for each finding. Set `upload-sarif` to `"true"` and grant `security-events: write` to upload SARIF.

## How this compares

| Approach | What it answers | What it does not answer |
| --- | --- | --- |
| Reading `AGENTS.md` | What the shared file says | Whether Claude Code, Gemini CLI, or Codex actually load that file, the nested files, the skills, and the MCP servers |
| A generator such as Ruler | How to write one config out to many agents | Whether an existing repository, which never adopted the generator, is already consistent |
| An instruction linter | Whether a context file is well formed, or still matches the code | A per-agent map of instructions, skills, rules, and MCP servers |
| agent-parity | Which of the seven agents load which instructions, skills, rules, and MCP servers | Whether the instructions are true, or whether the code matches them |

## Tests

```bash
npm test
npm run test:coverage
```

The 2026-12-24 coverage run: 64 tests, 84.3% statements, 79.54% branches, 87.23% functions, 84.3% lines. See [docs/coverage.md](https://github.com/ramivzn06/agent-parity/blob/main/docs/coverage.md).

## License

MIT
