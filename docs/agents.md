# Agent loading rules

These pages record the default, repository-level discovery rules the checker uses. Home-directory config is out of scope. Links were checked against the official vendor docs on 2026-12-24.

- [Claude Code](agents/claude-code.md)
- [Codex](agents/codex.md)
- [Cursor](agents/cursor.md)
- [GitHub Copilot](agents/copilot.md)
- [Gemini CLI](agents/gemini-cli.md)
- [OpenCode](agents/opencode.md)
- [Windsurf and Devin CLI](agents/windsurf.md)

Extended agents join the default matrix only when their project files are present, or when `--agents all` is set. Amp and Jules have no unique repository file, so they appear only when named in `--agents`.

- [Cline](agents/cline.md)
- [Roo Code](agents/roo.md)
- [Kiro](agents/kiro.md)
- [Zed](agents/zed.md)
- [Junie](agents/junie.md)
- [Amp](agents/amp.md)
- [Jules](agents/jules.md)

Aider is not included. Its conventions file loads only when passed with `--read` or listed in `.aider.conf.yml`. https://aider.chat/docs/usage/conventions.html
