# CON01 · Opposite package manager instructions

## Rationale

Run `agent-parity --conflicts` to look for direct contradictions across files. The check is experimental. It does not interpret prose or decide which rule takes precedence.

For example, if AGENTS.md says “Always use pnpm.” and CLAUDE.md says “Never use pnpm.”, the result names both files and line numbers. An import alone does not declare an exception.

The detector matches English lines beginning with “Always use”, “Must use”, “Never use”, “Do not use” or “Must not use” followed by npm, pnpm, yarn or bun. A list bullet and final period are optional. Different tools, conditional phrases and instructions in other languages are outside its scope.

It checks selected root instruction files (AGENTS.md, AGENTS.override.md, CLAUDE.md, .claude/CLAUDE.md, GEMINI.md and .github/copilot-instructions.md) for Claude Code, Codex, Cursor, Copilot, Gemini CLI and OpenCode, plus unconditional rules in .claude/rules and .cursor/rules. Nested packages, transitive imports and files larger than 64 KiB are skipped.

It considers text before headings and under general headings such as “General”, “Rules” or “Package manager”. Other Markdown hash headings and their subsections are skipped to avoid treating local exceptions as global requirements. Fenced code, HTML comments and frontmatter are ignored when matching directives. Up to 20 examples are returned, using the first eligible opposite directive for each match.

## Fix

Read both locations and check whether their scope overlaps. Keep shared requirements in one imported file if applicable. No automatic fix is available.

If the difference is intentional, put `<!-- agent-parity-disable-next-line CON01 -->` immediately before either directive. The existing `agent-specific` marker excludes the entire file. Moving either directive without changing its meaning preserves the baseline match.

https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON01.md
