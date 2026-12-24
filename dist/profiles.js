export const PROFILES = {
    claude: {
        id: "claude",
        label: "Claude Code",
        docs: [
            // CLAUDE.md / .claude/CLAUDE.md / CLAUDE.local.md. AGENTS.md and .claude/AGENTS.md
            // load by default only when none of those Claude files exist in the working
            // directory or above. A nested AGENTS.md is read on demand only in that same case,
            // and Claude does not read AGENTS.md under .agents/.
            // https://code.claude.com/docs/en/memory
            "https://code.claude.com/docs/en/memory",
            // Project skills: .claude/skills, including nested and plugin skills.
            "https://code.claude.com/docs/en/skills",
            // Project MCP: .mcp.json
            "https://code.claude.com/docs/en/mcp",
        ],
    },
    codex: {
        id: "codex",
        label: "Codex",
        docs: [
            // AGENTS.override.md then AGENTS.md from git root to cwd. Empty files are skipped.
            // 32 KiB default budget. CLAUDE.md only via fallback config.
            "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
            // Repo skills: .agents/skills from the current directory up to the repository root.
            // https://learn.chatgpt.com/docs/build-skills
            "https://learn.chatgpt.com/docs/build-skills",
            // MCP: [mcp_servers] in config.toml, including trusted project .codex/config.toml.
            "https://learn.chatgpt.com/docs/config-file/config-reference",
        ],
    },
    cursor: {
        id: "cursor",
        label: "Cursor",
        docs: [
            // AGENTS.md at the root and in subdirectories. Project rules: .cursor/rules/*.mdc.
            // A plain .md in .cursor/rules is ignored by the Agents Window. .cursorrules is the legacy file.
            "https://cursor.com/docs/rules",
            // Skills: .agents/skills, .cursor/skills, plus .claude/skills and .codex/skills.
            "https://cursor.com/docs/skills",
            // MCP: .cursor/mcp.json
            "https://cursor.com/docs/mcp",
        ],
    },
    copilot: {
        id: "copilot",
        label: "GitHub Copilot",
        docs: [
            // .github/copilot-instructions.md, path instructions in .github/instructions/**/*.instructions.md,
            // AGENTS.md, and root CLAUDE.md / GEMINI.md on agent surfaces.
            "https://docs.github.com/en/copilot/reference/custom-instructions-support",
            "https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions",
            // Skills: .github/skills, .claude/skills, .agents/skills.
            "https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills",
            // Copilot CLI project MCP: .mcp.json and .github/mcp.json. .vscode/mcp.json is not read by the CLI.
            "https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers",
            // VS Code Copilot historically used .vscode/mcp.json; native destination is now workspace .mcp.json.
            "https://code.visualstudio.com/docs/agents/reference/mcp-configuration",
        ],
    },
    gemini: {
        id: "gemini",
        label: "Gemini CLI",
        docs: [
            // Default context file is GEMINI.md. AGENTS.md loads only when context.fileName lists it.
            "https://geminicli.com/docs/cli/gemini-md/",
            // Skills: .gemini/skills or the .agents/skills alias.
            "https://geminicli.com/docs/cli/using-agent-skills/",
            // MCP: mcpServers in .gemini/settings.json.
            "https://geminicli.com/docs/reference/configuration",
        ],
    },
    opencode: {
        id: "opencode",
        label: "OpenCode",
        docs: [
            // AGENTS.md, with CLAUDE.md as a fallback in a directory that has no AGENTS.md.
            "https://opencode.ai/docs/instructions/",
            // Skills: .opencode/skills, .claude/skills, .agents/skills.
            "https://opencode.ai/docs/skills/",
            // MCP: opencode.json / opencode.jsonc, v1 flat map or v2 mcp.servers.
            "https://opencode.ai/docs/mcp-servers/",
        ],
    },
    cline: {
        id: "cline",
        label: "Cline",
        docs: ["https://docs.cline.bot/customization/cline-rules", "https://docs.cline.bot/customization/skills"],
    },
    roo: {
        id: "roo",
        label: "Roo Code",
        docs: ["https://roocodeinc.github.io/Roo-Code/features/custom-instructions/"],
    },
    kiro: {
        id: "kiro",
        label: "Kiro",
        docs: [
            "https://kiro.dev/docs/steering/",
            "https://kiro.dev/docs/skills/",
            "https://kiro.dev/docs/mcp/configuration/",
        ],
    },
    zed: {
        id: "zed",
        label: "Zed",
        docs: ["https://zed.dev/docs/ai/instructions", "https://zed.dev/docs/ai/skills"],
    },
    junie: {
        id: "junie",
        label: "Junie",
        docs: ["https://junie.jetbrains.com/docs/guidelines-and-memory.html"],
    },
    amp: {
        id: "amp",
        label: "Amp",
        docs: ["https://ampcode.com/docs/customize/agents-md"],
    },
    jules: {
        id: "jules",
        label: "Jules",
        docs: ["https://jules.google/docs/"],
    },
    windsurf: {
        id: "windsurf",
        label: "Windsurf",
        docs: [
            // Devin CLI reads AGENTS.md, CLAUDE.md, .windsurfrules, .devin/rules, and legacy .windsurf/rules.
            // Cursor rules are imported by default (read_config_from.cursor).
            "https://docs.devin.ai/cli/extensibility/rules",
            // Skills: .devin/skills, .windsurf/skills, .agents/skills, plus Claude/Copilot/Codex skill dirs by default.
            "https://docs.devin.ai/cli/extensibility/skills",
            // Project MCP: .devin/mcp_config.json. Legacy Windsurf project file: .windsurf/mcp_config.json.
            "https://docs.devin.ai/cli/extensibility/mcp/configuration",
        ],
    },
};
export const CODEX_DOC_BUDGET = 32 * 1024;
export function skillVisibleTo(agent, kind) {
    switch (agent) {
        case "claude":
            return kind === "claude" || kind === "claude-plugin";
        case "codex":
            return kind === "agents";
        case "cursor":
            return kind === "agents" || kind === "cursor" || kind === "claude" || kind === "codex";
        case "copilot":
            return kind === "github" || kind === "claude" || kind === "agents";
        case "gemini":
            return kind === "gemini" || kind === "agents";
        case "opencode":
            return kind === "opencode" || kind === "claude" || kind === "agents";
        case "windsurf":
            // Devin CLI / Windsurf defaults, read_config_from all true.
            // https://docs.devin.ai/cli/extensibility/skills
            // https://docs.devin.ai/cli/reference/configuration/config-file
            return (kind === "devin" ||
                kind === "windsurf" ||
                kind === "agents" ||
                kind === "claude" ||
                kind === "github" ||
                kind === "codex");
        case "cline":
            // https://docs.cline.bot/customization/skills
            return kind === "cline" || kind === "cline-legacy" || kind === "claude" || kind === "agents";
        case "kiro":
            // .kiro/skills always. .agents/skills on Kiro CLI 3.7.1+.
            // https://kiro.dev/docs/skills/
            return kind === "kiro" || kind === "agents";
        case "zed":
            // https://zed.dev/docs/ai/skills
            return kind === "agents";
        case "amp":
            // Amp orbs doc names .agents/skills. https://ampcode.com/docs/orbs/optimizing
            return kind === "agents";
        case "roo":
        case "junie":
        case "jules":
            // No project skill directory confirmed in the official docs checked for this change.
            return false;
        default: {
            const exhaustive = agent;
            return exhaustive;
        }
    }
}
//# sourceMappingURL=profiles.js.map