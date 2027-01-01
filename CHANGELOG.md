# Changelog

This project follows [Semantic Versioning](https://semver.org/).

## Unreleased

- Add Native 100, a real multi-file task catalog, private offline cross-lab intake and a monthly replay of the archived results.
- Add a repeatable, subscription-only native GPT pilot on two historical tasks with offline patch grading.
- Publish four CLI trials with a shared local backend, paired Docker evaluation and private patch checks.
- Add Autonomous Arena with multi-file trials, 300 indexed SWE-bench Lite tasks, a local Python agent and optional Docker grading.
- Add a guided clsx maintenance task with six replayable local model trials and independent regression checks.
- Add Dev1000, Real Repo Arena, local instruction experiments, a loopback API, a typed SDK and five optional hosted adapters.

## 4.0.0-rc.5

- Evaluate JavaScript patch selection on 100 tasks with three prompts and ten separate calibration questions.
- Replay public answers offline, exchange provider-neutral JSONL, and inspect Arena reliability by agent.

- Compare three prompt styles on two local models and replay all 36 task outcomes offline.

- Compare two Arena JSON reports with `history --compare base.json candidate.json [--json]`. A drop in compliant successes for any agent and task returns exit code 1, even when the overall score stays flat.

## 4.0.0-rc.4

- Open Studio in a browser, compare sample scans and inspect a local JSON report.
- Run the shared reference benchmark in memory and export JSONL.
- Explore Arena by task and follow the French tutorial from diagnosis to CI.
- Add browser parity checks and contribution templates for reproducible cases.

## 4.0.0-rc.3

- Restore the original Agent Parity wordmark and simplify project and leaderboard views.
- Open findings and attempts in a detail panel. Copy commands, collapse navigation and customize single-key shortcuts.

## 4.0.0-rc.2

- Navigate Studio using the sidebar and keyboard search. Switch between light and dark mode and inspect first-pass, recovered and failed tasks separately.
- Explore the public Arena using mobile results cards, sortable rankings and task-level evidence.

## 4.0.0-rc.1 · integrated preview

- Launch Studio for local findings, comparisons, timelines, experiments and instruction reviews.
- Record client evidence, evaluate arithmetic repairs, compare rewrites on held-out tasks and export synthetic JSONL.
- Apply experimental policy v1 and reproduce the public Arena pilot. This preview combines planned milestones without implying intermediate releases.

### Included runtime experiments

- Observe Claude Code startup and probe Codex request construction on synthetic projects.
- Compare guided and control answers with local models or explicit agent adapters. Export JSON and JSONL or enforce a guided pass threshold in CI.

## 2.1.1

First public v2 release. Includes the 2.0 and 2.1 milestones below.

- See the most important finding and a next step before the source table. Narrow terminals switch to a list. Use --details for evidence and links. Integrations parsing human output should switch to --json.
- Filter the offline report by agent and severity, search findings and reset filters.
- Inspect sources, preview fixes and run visibility tests in VS Code.

### Visibility tests

- Turn file traces into repeatable visibility tests with verify --init, require and forbid.
- Run the same suite from the CLI, the JavaScript API and the optional verify input in the GitHub Action.

### Project analysis

This build combines four planned milestones. No intermediate release is implied.

- 1.5 scope: trace a file, review repairs with doctor and export interactive offline HTML.
- 1.6 scope: undo doctor repairs, estimate repeated context and review seven families of conflicts.
- 1.7 scope: compare Git revisions and gate the Action on regressions with base-ref.
- 2.0 scope: preview findings in VS Code and optionally recognize selected English and French paraphrases offline.

## 1.4.0 - 2027-01-01

- Compare any two agents with `compare claude codex [directory]` or the JavaScript API `compareAgents`. Use `--demo` for a built-in example.
- Block detected credentials in MCP commands, arguments and URLs before syncing. Review values manually because detection is heuristic.

- Validate and stage MCP changes before initialization. Preserve malformed and commented destinations. Empty synchronizations succeed without writing.
- Repair relative imports in .claude/CLAUDE.md. Respect explicit agent differences and guard linked write targets.
- Align Action outputs with the agent filter and enforce thresholds after reporting.
- Improve context selection, budget accounting, Git path handling, and Copilot CLI MCP provenance in explain.
- Add experimental --conflicts for opposite package manager directives. CON01 never affects the score or exit status.

## 1.3.0 - 2026-12-25

- Add `agent-parity why <path>` to say whether an agent loads a file, with the rule, the official doc, and the fix.
- Add a provenance page for every finding code under `docs/rules/`, a `rules` command, and `helpUri` on JSON and SARIF findings.
- Add a weekly docs-drift workflow that hashes the official doc pages and opens or updates a GitHub issue when a page changes.
- Add config severity overrides, inline suppressions, a baseline file, and `--changed` for monorepos.
- Export `check` and `explain`, publish a JSON Schema with `schemaVersion`, and add GitHub, JUnit, and markdown reporters.
- Validate skill frontmatter against the Agent Skills spec (SKL06–SKL09).
- Detect project commands, subagents, hooks, and prompt files (EXT01) and show them in `explain`.
- Include Cline, Roo Code, Kiro, Zed, Junie, Amp, and Jules when their project files are present or `--agents all` is set. Aider is omitted because it does not auto-load a project instruction file.
- Detect hardcoded MCP secrets (MCP03) and unsupported environment interpolation (MCP04). Secret values are masked.
- Warn when instruction files cite missing paths or package scripts (INS11), and when loaded instruction context exceeds a token budget (INS12). Codex truncation names the file and the overflow bytes.
- Compare ignore coverage across agents (IGN01, IGN02) and show that coverage in `explain`.
- Add a read-only stdio MCP server, `agent-parity mcp`, with `check_parity`, `explain_context`, and `preview_fix`.
- Document verified loading-rule updates: Copilot CLI reads `.github/mcp.json` and not `.vscode/mcp.json`; Claude Code `AGENTS.md` caveats; Copilot `REVIEW.md`; OpenCode `instructions`; Gemini CLI just-in-time nested `GEMINI.md`.
- Compare MCP command, args, and URL across client configs (MCP02). `sync --mcp --from <agent>` adds missing servers and never copies env values, headers, or other secrets.
- Expand `explain` into a per-agent load order with byte size, a rough token estimate, imported files, and files that are shadowed or ignored.
- Add `init` and `sync`. Both are dry-run by default. `--write` creates `AGENTS.md` when needed and wires Claude Code and Gemini CLI with `@AGENTS.md`.
- Print a markdown badge with `--badge`, include the badge in JSON, and let the GitHub Action comment a score summary on pull requests.

## 1.2.0 - 2026-12-24

- Stop crashing on invalid `agent-parity.config.json`; exit 2 with a parse error.
- Treat an unreadable instruction file as unreadable, not as a broken symlink.
- Flag identical unlinked `CLAUDE.md` and `AGENTS.md` copies as INS03.
- Load Claude Code from `CLAUDE.local.md` and `.claude/AGENTS.md` using the current memory rules.
- Show `AGENT.md` to Windsurf. Prefer Codex `AGENTS.override.md` and skip empty Codex instruction files.
- Discover skills nested under grouping directories, matching Codex, Cursor, and OpenCode.
- Flag broken `GEMINI.md` symlinks. Accept mixed Windows and POSIX path separators.
- Reject unknown `--agents` values. Include JSON summary fields and actionable manual fix text.

## 1.1.1 - 2026-12-24

- Fix the CLI doing nothing and exiting 0 when started through its bin symlink, as npm, `npx`, and pre-commit do. Direct `node dist/cli.js` runs were not affected.
- Add a pre-commit hook definition (`.pre-commit-hooks.yaml`) and document pre-commit, Lefthook, and Husky setups.
- Pin the GitHub Action example to `@v1` and set the action badge colour to green.

- Document each check with a rationale and a fix, and add one loading-rule page per agent.
- Point SARIF rules at those check pages and give every result a start line for code scanning.
- Add a README demo of a real run, Action docs, and community templates.
- Keep `dist/cli.js` executable after `npm run build`.
- Describe the 60-repository review as a self-review.

## 1.0.0 - 2026-12-24

- Add Windsurf to the agent matrix.
- Check Cursor rules, Copilot path instructions, Claude rules, and Windsurf rules.
- Report root instruction files that only one agent loads: `CLAUDE.md`, `GEMINI.md`, and Copilot instructions.
- Report skills that live only in `.github/skills`, `.gemini/skills`, `.opencode/skills`, `.cursor/skills`, or `.codex/skills`.
- Print a short explanation and an official docs link on every finding.
- Colour the text report on a TTY. `--no-color` and `NO_COLOR` turn colour off.
- Accept Windows and POSIX paths.
- Make `--fix` idempotent.
- Skip vendored checkouts, skill-directory instruction files, and scaffold templates.
- Document each check in `docs/checks/`.
- Public source: https://github.com/ramivzn06/agent-parity. The npm package is not published.

## 0.1.0 - 2026-12-24

- First release.
- Read-only diagnosis for Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, and OpenCode.
- Checks INS01–INS07, SKL01–SKL04, MCP01, and LOC01.
- Text matrix, JSON, SARIF, `explain`, and safe `--fix` for symlinks and `@AGENTS.md` imports.
- GitHub Action with pull request annotations and optional SARIF output.
