# Changelog

This project follows [Semantic Versioning](https://semver.org/).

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
