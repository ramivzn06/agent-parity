/** Official docs cited by each check. Keep these URLs in sync with src/profiles.ts. */
export const CHECK_DOCS = {
    CON01: {
        detail: "Opposite explicit package manager directives. Check whether both apply to the same task.",
        docs: "https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON01.md",
    },
    CON02: {
        detail: "Incompatible Node.js or Python version requirements. Check the target runtime.",
        docs: "https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON02.md",
    },
    CON03: {
        detail: "Check which test command is required for this task.",
        docs: "https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON03.md",
    },
    CON04: {
        detail: "Review the formatter requirements for this project.",
        docs: "https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON04.md",
    },
    CON05: {
        detail: "Check which branches allow the same Git operation.",
        docs: "https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON05.md",
    },
    CON06: {
        detail: "Review the required and forbidden changes to this file.",
        docs: "https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON06.md",
    },
    CON07: {
        detail: "Check the validation steps expected before committing.",
        docs: "https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON07.md",
    },
    INS01: {
        detail: "Claude Code reads CLAUDE.md and does not also read AGENTS.md when a CLAUDE.md exists above, unless CLAUDE.md imports or links to it.",
        docs: "https://code.claude.com/docs/en/memory",
    },
    INS02: {
        detail: "A sentence that mentions AGENTS.md is not an import. Claude Code expands @AGENTS.md, and a symlink makes both names the same file.",
        docs: "https://code.claude.com/docs/en/memory",
    },
    INS03: {
        detail: "Near-copies drift as soon as one file is edited. Link them with @AGENTS.md or a symlink.",
        docs: "https://code.claude.com/docs/en/memory",
    },
    INS04: {
        detail: "By default Claude Code reads a nested AGENTS.md only when no CLAUDE.md, .claude/CLAUDE.md, or CLAUDE.local.md exists in that directory or above it.",
        docs: "https://code.claude.com/docs/en/memory",
    },
    INS05: {
        detail: "Codex and Cursor load AGENTS.md. They do not load CLAUDE.md unless Codex is configured with project_doc_fallback_filenames.",
        docs: "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
    },
    INS06: {
        detail: "Claude Code and Gemini CLI expand @path imports. A missing target, a broken symlink, or an unreadable instruction file means those agents never receive the instructions.",
        docs: "https://code.claude.com/docs/en/memory",
    },
    INS07: {
        detail: "Codex concatenates AGENTS.md from the repository root to the working directory and stops at project_doc_max_bytes, 32 KiB by default.",
        docs: "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
    },
    INS08: {
        detail: "A root CLAUDE.md with no AGENTS.md leaves Codex and Cursor without the repository instructions. Copilot, OpenCode, and Windsurf can read a root CLAUDE.md.",
        docs: "https://cursor.com/docs/rules",
    },
    INS09: {
        detail: "Gemini CLI reads GEMINI.md by default. Claude Code, Codex, Cursor, OpenCode, and Windsurf do not. Copilot can read a root GEMINI.md on agent surfaces.",
        docs: "https://geminicli.com/docs/cli/gemini-md/",
    },
    INS10: {
        detail: "Copilot reads .github/copilot-instructions.md. The other agents in this report do not. Shared instructions belong in AGENTS.md.",
        docs: "https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions",
    },
    SKL01: {
        detail: "Claude Code loads project skills from .claude/skills. A skill that exists only under .agents/skills is invisible to Claude Code.",
        docs: "https://code.claude.com/docs/en/skills",
    },
    SKL02: {
        detail: "Codex loads .agents/skills. Gemini CLI loads .gemini/skills or .agents/skills. A skill that exists only under .claude/skills is invisible to both.",
        docs: "https://learn.chatgpt.com/docs/build-skills",
    },
    SKL03: {
        detail: "Skills outside the directories an agent scans are not loaded unless the instruction files point at them.",
        docs: "https://code.claude.com/docs/en/skills",
    },
    SKL04: {
        detail: "Two copies of the same skill name with different SKILL.md text means agents can follow different instructions for the same skill.",
        docs: "https://code.claude.com/docs/en/skills",
    },
    SKL05: {
        detail: "Some skill directories are read by only one agent. Other agents never see those skills unless the same skill is also in a directory they scan.",
        docs: "https://cursor.com/docs/skills",
    },
    MCP01: {
        detail: "Each agent reads its own project MCP file. A server listed in only one of those files is available to only that agent.",
        docs: "https://code.claude.com/docs/en/mcp",
    },
    MCP02: {
        detail: "The same MCP server name can point at a different command or URL in each client file. Agents then talk to different servers.",
        docs: "https://code.claude.com/docs/en/mcp",
    },
    LOC01: {
        detail: "Local override files are meant to stay on one machine. A committed copy applies one person's settings to everyone who clones the repository.",
        docs: "https://code.claude.com/docs/en/memory",
    },
    RUL01: {
        detail: ".cursorrules is the legacy Cursor rules file. Current Cursor project rules live in .cursor/rules as .mdc files. Other agents do not load .cursorrules.",
        docs: "https://cursor.com/docs/rules",
    },
    RUL02: {
        detail: "The Cursor Agents Window ignores a plain .md file in .cursor/rules. Use .mdc, or put shared instructions in AGENTS.md. Devin CLI still reads .cursor/rules/*.md.",
        docs: "https://cursor.com/docs/rules",
    },
    RUL03: {
        detail: "An always-on Cursor rule is loaded by Cursor and, by default, by Windsurf. Claude Code, Codex, Copilot, Gemini CLI, and OpenCode do not load .cursor/rules.",
        docs: "https://cursor.com/docs/rules",
    },
    COP01: {
        detail: "A path-specific Copilot instruction file needs applyTo frontmatter. Without it, Copilot does not know which files the instructions apply to.",
        docs: "https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions",
    },
    COP02: {
        detail: "Path-specific instructions in .github/instructions apply only to Copilot. They are not a substitute for AGENTS.md.",
        docs: "https://docs.github.com/en/copilot/reference/custom-instructions-support",
    },
    WIN01: {
        detail: "Windsurf and Devin load .windsurfrules, .windsurf/rules, and .devin/rules. The other agents in this report do not.",
        docs: "https://docs.devin.ai/cli/extensibility/rules",
    },
    MCP03: {
        detail: "A committed MCP config can contain a literal API key, bearer token, or URL password. The finding masks the value and never prints the secret.",
        docs: "https://code.claude.com/docs/en/mcp",
    },
    MCP04: {
        detail: "Each client expands a different environment syntax. A reference the client does not document is left as literal text.",
        docs: "https://code.claude.com/docs/en/mcp",
    },
    INS11: {
        detail: "A backticked path or package script in an instruction file should still exist. A stale reference sends the agent to a missing file or command.",
        docs: "https://code.claude.com/docs/en/memory",
    },
    INS12: {
        detail: "Loaded instruction context is estimated in tokens. Codex also truncates the AGENTS.md chain at project_doc_max_bytes, 32 KiB by default.",
        docs: "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
    },
    IGN01: {
        detail: "Ignore coverage is per agent. A file excluded for one agent can stay visible to another agent that has no matching ignore rule.",
        docs: "https://code.claude.com/docs/en/permissions",
    },
    IGN02: {
        detail: "A sensitive pattern excluded for one agent should be excluded for every agent that has ignore coverage.",
        docs: "https://code.claude.com/docs/en/permissions",
    },
    CLR01: {
        detail: "Claude Code loads .claude/rules. Windsurf imports Claude config by default. Codex, Cursor, Copilot, Gemini CLI, and OpenCode do not load those rule files.",
        docs: "https://code.claude.com/docs/en/memory",
    },
    SKL06: {
        detail: "The Agent Skills spec requires a name of 1-64 lowercase letters, numbers, and single hyphens.",
        docs: "https://agentskills.io/specification",
    },
    SKL07: {
        detail: "The Agent Skills spec requires a non-empty description of at most 1024 characters.",
        docs: "https://agentskills.io/specification",
    },
    SKL08: {
        detail: "The Agent Skills spec says the name must match the parent directory name.",
        docs: "https://agentskills.io/specification",
    },
    SKL09: {
        detail: "Fields outside the Agent Skills spec are vendor extensions. Other agents ignore fields they do not document.",
        docs: "https://agentskills.io/specification",
    },
    EXT01: {
        detail: "Project commands, subagents, hooks, and prompt files are usually loaded by one agent. Other agents never see them.",
        docs: "https://code.claude.com/docs/en/sub-agents",
    },
};
export function decorateFinding(finding) {
    const meta = CHECK_DOCS[finding.id];
    if (!meta)
        return finding;
    return { ...finding, detail: finding.detail ?? meta.detail, docs: finding.docs ?? meta.docs };
}
//# sourceMappingURL=docs.js.map