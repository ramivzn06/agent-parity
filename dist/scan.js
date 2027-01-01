import fs from "node:fs";
import path from "node:path";
import { geminiContextFileNames, jsonMcpDetails, jsonMcpServers, openCodeMcpDetails, openCodeMcpServers, parseJsonc, tomlMcpDetails, sha1Short, tomlInteger, tomlMcpServers, tomlStringArray, } from "./parse.js";
import { isDir, isFile, lexists, readlinkOrNull, readText, realpathOrNull, relPosix, SKIP_DIRS } from "./fsutil.js";
import { scanIgnore } from "./ignore.js";
import { CODEX_DOC_BUDGET } from "./profiles.js";
const INSTRUCTION_NAMES = new Set([
    "AGENTS.md",
    "AGENTS.override.md",
    "AGENT.md",
    "CLAUDE.md",
    "CLAUDE.local.md",
    "GEMINI.md",
]);
const LOCAL_NAMES = new Set(["CLAUDE.local.md", "AGENTS.local.md", "settings.local.json"]);
function skillKind(rel) {
    const posix = rel.replace(/\\/g, "/");
    if (posix === "skills")
        return "product";
    if (posix === ".claude/skills" || posix.endsWith("/.claude/skills"))
        return "claude";
    if (/^\.claude\/plugins\/[^/]+\/skills$/.test(posix))
        return "claude-plugin";
    if (posix === ".agents/skills" || posix.endsWith("/.agents/skills"))
        return "agents";
    if (posix === ".cursor/skills" || posix.endsWith("/.cursor/skills"))
        return "cursor";
    if (posix === ".codex/skills" || posix.endsWith("/.codex/skills"))
        return "codex";
    if (posix === ".github/skills" || posix.endsWith("/.github/skills"))
        return "github";
    if (posix === ".gemini/skills" || posix.endsWith("/.gemini/skills"))
        return "gemini";
    if (posix === ".opencode/skills" || posix.endsWith("/.opencode/skills"))
        return "opencode";
    if (posix === ".windsurf/skills" || posix.endsWith("/.windsurf/skills"))
        return "windsurf";
    if (posix === ".devin/skills" || posix.endsWith("/.devin/skills"))
        return "devin";
    if (posix === ".cline/skills" || posix.endsWith("/.cline/skills"))
        return "cline";
    if (posix === ".clinerules/skills" || posix.endsWith("/.clinerules/skills"))
        return "cline-legacy";
    if (posix === ".kiro/skills" || posix.endsWith("/.kiro/skills"))
        return "kiro";
    if (posix === ".agent/skills" ||
        posix === ".ai/skills" ||
        posix === ".fabro/skills" ||
        posix.endsWith("/.agent/skills") ||
        posix.endsWith("/.ai/skills")) {
        return "nonstandard";
    }
    return null;
}
const SKILL_SCAN_DEPTH = 6;
function listSkills(root, skillsDir, recursive) {
    const real = realpathOrNull(skillsDir);
    if (!real || !isDir(real))
        return [];
    const out = [];
    const seen = new Set();
    const visit = (dirAbs, depth) => {
        if (depth > SKILL_SCAN_DEPTH)
            return;
        const dirReal = realpathOrNull(dirAbs);
        if (!dirReal || seen.has(dirReal) || !isDir(dirReal))
            return;
        seen.add(dirReal);
        let entries = [];
        try {
            entries = fs.readdirSync(dirAbs, { withFileTypes: true });
        }
        catch {
            return;
        }
        const skillFileAbs = path.join(dirAbs, "SKILL.md");
        if (dirAbs !== skillsDir && isFile(skillFileAbs)) {
            const skillReal = realpathOrNull(dirAbs) ?? dirAbs;
            const text = readText(skillFileAbs) ?? "";
            out.push({
                name: path.basename(dirAbs),
                dir: relPosix(root, dirAbs),
                skillFile: relPosix(root, skillFileAbs),
                realpath: skillReal,
                sha: sha1Short(text),
                symlink: readlinkOrNull(dirAbs),
            });
            // A directory with SKILL.md is one skill. Grouping folders are walked;
            // nested skills inside a skill folder are not a documented layout.
            return;
        }
        if (!recursive && dirAbs !== skillsDir)
            return;
        for (const entry of entries) {
            if (entry.name.startsWith(".") || entry.name === "node_modules")
                continue;
            const child = path.join(dirAbs, entry.name);
            const directory = entry.isDirectory() || (entry.isSymbolicLink() && isDir(child));
            if (!directory)
                continue;
            if (!recursive && dirAbs === skillsDir) {
                const childSkill = path.join(child, "SKILL.md");
                if (!isFile(childSkill))
                    continue;
            }
            visit(child, depth + 1);
        }
    };
    visit(skillsDir, 0);
    return out.sort((a, b) => a.name.localeCompare(b.name) || a.dir.localeCompare(b.dir));
}
function skillRootIsRecursive(kind) {
    // Claude Code documents `.claude/skills/<skill-name>/SKILL.md`.
    // Codex, Cursor, and OpenCode walk grouping directories.
    return (kind !== "claude" && kind !== "claude-plugin" && kind !== "cline" && kind !== "cline-legacy" && kind !== "kiro");
}
function frontmatter(text) {
    if (!text.startsWith("---"))
        return "";
    const end = text.indexOf("\n---", 3);
    if (end < 0)
        return "";
    return text.slice(3, end);
}
function frontmatterValue(block, key) {
    const re = new RegExp(`^${key}:\\s*(.+)$`, "m");
    const match = re.exec(block);
    if (!match?.[1])
        return null;
    return match[1].trim().replace(/^["']|["']$/g, "");
}
function cursorAlwaysOn(text, kind) {
    if (kind === "cursorrules" || kind === "windsurfrules")
        return true;
    const block = frontmatter(text);
    if (kind === "cursor-md")
        return false;
    if (kind === "cursor-mdc")
        return /^alwaysApply:\s*true\s*$/m.test(block);
    if (kind === "claude-rule")
        return !/^paths:/m.test(block);
    if (kind === "copilot-path")
        return false;
    const trigger = frontmatterValue(block, "trigger");
    if (!trigger)
        return true;
    return trigger === "always_on";
}
function ruleKindFor(rel) {
    const posix = rel.replace(/\\/g, "/");
    if (posix === ".cursorrules" || posix.endsWith("/.cursorrules"))
        return "cursorrules";
    if (posix === ".windsurfrules" || posix.endsWith("/.windsurfrules"))
        return "windsurfrules";
    if (/(^|\/)\.cursor\/rules\/.+\.mdc$/.test(posix))
        return "cursor-mdc";
    if (/(^|\/)\.cursor\/rules\/.+\.md$/.test(posix) && !posix.endsWith("/README.md") && posix !== "README.md") {
        return "cursor-md";
    }
    if (/(^|\/)\.claude\/rules\/.+\.md$/.test(posix))
        return "claude-rule";
    if (/(^|\/)\.github\/instructions\/.+\.instructions\.md$/.test(posix))
        return "copilot-path";
    if (/(^|\/)\.windsurf\/rules\/.+\.md$/.test(posix))
        return "windsurf-rule";
    if (/(^|\/)\.devin\/rules\/.+\.md$/.test(posix))
        return "devin-rule";
    if (posix === ".windsurf/global_rules.md" || posix === ".devin/global_rules.md")
        return "windsurf-rule";
    return null;
}
function nestedCheckout(abs, root) {
    if (abs === root)
        return false;
    return lexists(path.join(abs, ".git"));
}
function walk(root, visit) {
    const rootReal = realpathOrNull(root) ?? root;
    const visited = new Set([rootReal]);
    const stack = [root];
    while (stack.length > 0) {
        const dir = stack.pop();
        if (!dir)
            continue;
        let entries = [];
        try {
            entries = fs.readdirSync(dir, { withFileTypes: true });
        }
        catch {
            continue;
        }
        for (const entry of entries) {
            const abs = path.join(dir, entry.name);
            const rel = relPosix(root, abs);
            const directory = entry.isDirectory() || (entry.isSymbolicLink() && isDir(abs));
            if (directory) {
                if (SKIP_DIRS.has(entry.name))
                    continue;
                if (nestedCheckout(abs, root))
                    continue;
                if (entry.isSymbolicLink()) {
                    const real = realpathOrNull(abs);
                    // Stay inside the repository and visit each real directory once.
                    // cal.com keeps Cursor rules at .cursor/rules -> ../agents/rules.
                    if (!real || (real !== rootReal && !real.startsWith(rootReal + path.sep)))
                        continue;
                    if (visited.has(real))
                        continue;
                    visited.add(real);
                }
                visit(abs, rel, entry);
                stack.push(abs);
                continue;
            }
            visit(abs, rel, entry);
        }
    }
}
function hasMcpKey(parsed) {
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
        return false;
    const record = parsed;
    return "mcp" in record || "mcpServers" in record || "servers" in record;
}
function readMcpFile(root, rel, agents, mode) {
    const abs = path.join(root, rel);
    if (!isFile(abs))
        return null;
    const text = readText(abs) ?? "";
    try {
        if (mode === "toml") {
            const servers = tomlMcpServers(text);
            // .codex/config.toml is general Codex config. Count it as an MCP file only
            // when it actually declares mcp_servers. PostHog's file is sandbox setup.
            if (servers.length === 0 && !/^\s*\[mcp_servers[\].]/m.test(text))
                return null;
            return { file: rel, agents, servers, details: tomlMcpDetails(text), parseError: null };
        }
        const parsed = parseJsonc(text);
        if (mode === "opencode") {
            const servers = openCodeMcpServers(parsed);
            if (servers.length === 0 && !hasMcpKey(parsed))
                return null;
            return { file: rel, agents, servers, details: openCodeMcpDetails(parsed), parseError: null };
        }
        if (mode === "vscode") {
            const details = jsonMcpDetails(parsed, ["servers", "mcpServers"]);
            return {
                file: rel,
                agents,
                servers: jsonMcpServers(parsed, ["servers", "mcpServers"]),
                details,
                parseError: null,
            };
        }
        const servers = jsonMcpServers(parsed, ["mcpServers", "servers"]);
        // .gemini/settings.json holds many settings. It is an MCP config only when it names servers.
        if (rel === ".gemini/settings.json" && servers.length === 0 && !hasMcpKey(parsed))
            return null;
        const details = jsonMcpDetails(parsed, ["mcpServers", "servers"]);
        const bare = servers.length === 0 && !hasMcpKey(parsed) && parsed && typeof parsed === "object" && !Array.isArray(parsed)
            ? Object.keys(parsed).filter((key) => key !== "$schema")
            : [];
        const names = servers.length > 0 ? servers : bare.sort();
        return {
            file: rel,
            agents,
            servers: names,
            details: details.length > 0 ? details : names.map((name) => ({ name, command: null, args: [], url: null, type: null })),
            parseError: null,
        };
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "parse error";
        return { file: rel, agents, servers: [], details: [], parseError: message };
    }
}
export function scanRepo(root) {
    const instructionDirs = new Set();
    const skillRoots = [];
    const localFiles = [];
    const rules = [];
    const seenSkillRoots = new Set();
    const seenRules = new Set();
    const productReal = realpathOrNull(path.join(root, "skills"));
    const considerSkillRoot = (abs, rel) => {
        let kind = skillKind(rel);
        if (!kind || seenSkillRoots.has(rel))
            return;
        if (!isDir(abs) && !readlinkOrNull(abs))
            return;
        if (!isDir(abs))
            return;
        const real = realpathOrNull(abs);
        // A tool skill directory that resolves to the published skills/ catalog is still product skills.
        if (productReal && real === productReal)
            kind = "product";
        seenSkillRoots.add(rel);
        skillRoots.push({
            rel,
            kind,
            dirSymlink: readlinkOrNull(abs),
            skills: listSkills(root, abs, skillRootIsRecursive(kind)),
        });
    };
    const considerRule = (abs, rel) => {
        const kind = ruleKindFor(rel);
        if (!kind || seenRules.has(rel))
            return;
        const text = readText(abs);
        if (text === null)
            return;
        seenRules.add(rel);
        const block = frontmatter(text);
        rules.push({
            rel,
            kind,
            alwaysOn: cursorAlwaysOn(text, kind),
            applyTo: kind === "copilot-path" ? frontmatterValue(block, "applyTo") : null,
        });
    };
    for (const rel of [
        ".claude/skills",
        ".agents/skills",
        ".cursor/skills",
        ".codex/skills",
        ".github/skills",
        ".gemini/skills",
        ".opencode/skills",
        ".windsurf/skills",
        ".devin/skills",
        ".cline/skills",
        ".clinerules/skills",
        ".kiro/skills",
        ".agent/skills",
        ".ai/skills",
        ".fabro/skills",
        "skills",
    ]) {
        considerSkillRoot(path.join(root, rel), rel);
    }
    const pluginsDir = path.join(root, ".claude", "plugins");
    if (isDir(pluginsDir)) {
        for (const name of fs.readdirSync(pluginsDir)) {
            const rel = `.claude/plugins/${name}/skills`;
            considerSkillRoot(path.join(root, rel), rel);
        }
    }
    for (const rel of [".cursorrules", ".windsurfrules", ".windsurf/global_rules.md", ".devin/global_rules.md"]) {
        if (lexists(path.join(root, rel)))
            considerRule(path.join(root, rel), rel);
    }
    walk(root, (abs, rel, dirent) => {
        const base = path.basename(abs);
        if (dirent.isDirectory() || (dirent.isSymbolicLink() && isDir(abs))) {
            if (base === "skills")
                considerSkillRoot(abs, rel);
            return;
        }
        if (INSTRUCTION_NAMES.has(base) ||
            rel === ".claude/CLAUDE.md" ||
            rel === ".claude/AGENTS.md" ||
            rel === ".github/copilot-instructions.md") {
            const dir = path.posix.dirname(rel);
            instructionDirs.add(dir === "." ? "." : dir);
        }
        if (LOCAL_NAMES.has(base))
            localFiles.push(rel);
        considerRule(abs, rel);
    });
    for (const rel of [
        "AGENTS.md",
        "AGENTS.override.md",
        "AGENT.md",
        "CLAUDE.md",
        "CLAUDE.local.md",
        ".claude/CLAUDE.md",
        ".claude/AGENTS.md",
        "GEMINI.md",
        ".github/copilot-instructions.md",
    ]) {
        if (lexists(path.join(root, rel)))
            instructionDirs.add(".");
    }
    const mcp = [];
    const push = (source) => {
        if (source)
            mcp.push(source);
    };
    // Claude Code project MCP. https://code.claude.com/docs/en/mcp
    // Copilot CLI also reads .mcp.json. https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
    push(readMcpFile(root, ".mcp.json", ["claude", "copilot"], "json"));
    push(readMcpFile(root, ".github/mcp.json", ["copilot"], "json"));
    // Cursor project MCP. https://cursor.com/docs/mcp
    push(readMcpFile(root, ".cursor/mcp.json", ["cursor"], "json"));
    // Copilot CLI does not read .vscode/mcp.json.
    // https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
    // Current VS Code Copilot docs prefer workspace .mcp.json. .vscode/mcp.json is the deprecated Local harness file.
    // https://code.visualstudio.com/docs/agents/reference/mcp-configuration
    push(readMcpFile(root, ".vscode/mcp.json", ["copilot"], "vscode"));
    push(readMcpFile(root, ".codex/config.toml", ["codex"], "toml"));
    push(readMcpFile(root, "opencode.json", ["opencode"], "opencode"));
    push(readMcpFile(root, "opencode.jsonc", ["opencode"], "opencode"));
    push(readMcpFile(root, ".gemini/settings.json", ["gemini"], "json"));
    // Devin / Windsurf project MCP. https://docs.devin.ai/cli/extensibility/mcp/configuration
    push(readMcpFile(root, ".devin/mcp_config.json", ["windsurf"], "json"));
    // Legacy Windsurf project MCP. Not an official Devin CLI path; still seen in older Windsurf repos.
    push(readMcpFile(root, ".windsurf/mcp_config.json", ["windsurf"], "json"));
    // Kiro workspace MCP. https://kiro.dev/docs/mcp/configuration/
    push(readMcpFile(root, ".kiro/settings/mcp.json", ["kiro"], "json"));
    let geminiContextFiles = null;
    const geminiSettings = path.join(root, ".gemini", "settings.json");
    if (isFile(geminiSettings)) {
        try {
            geminiContextFiles = geminiContextFileNames(parseJsonc(readText(geminiSettings) ?? ""));
        }
        catch {
            geminiContextFiles = null;
        }
    }
    let codexFallbackFilenames = [];
    let codexDocMaxBytes = CODEX_DOC_BUDGET;
    const codexConfig = path.join(root, ".codex", "config.toml");
    if (isFile(codexConfig)) {
        const text = readText(codexConfig) ?? "";
        codexFallbackFilenames = tomlStringArray(text, "project_doc_fallback_filenames") ?? [];
        codexDocMaxBytes = tomlInteger(text, "project_doc_max_bytes") ?? CODEX_DOC_BUDGET;
    }
    return {
        root,
        instructionDirs: [...instructionDirs].sort(),
        skillRoots: skillRoots.sort((a, b) => a.rel.localeCompare(b.rel)),
        mcp,
        localFiles: localFiles.sort(),
        rules: rules.sort((a, b) => a.rel.localeCompare(b.rel)),
        geminiContextFiles,
        codexFallbackFilenames,
        codexDocMaxBytes,
        openCodeInstructions: readOpenCodeInstructions(root),
        reviewMd: isFile(path.join(root, "REVIEW.md")),
        ignore: scanIgnore(root),
    };
}
function readOpenCodeInstructions(root) {
    for (const rel of ["opencode.json", "opencode.jsonc"]) {
        const abs = path.join(root, rel);
        if (!isFile(abs))
            continue;
        try {
            const parsed = parseJsonc(readText(abs) ?? "{}");
            if (!parsed || typeof parsed !== "object")
                continue;
            const instructions = parsed.instructions;
            if (!Array.isArray(instructions))
                continue;
            return instructions.filter((item) => typeof item === "string" && item.trim().length > 0);
        }
        catch {
            continue;
        }
    }
    return [];
}
export function readInstruction(root, rel) {
    const abs = path.join(root, rel);
    const present = lexists(abs);
    const symlink = present ? readlinkOrNull(abs) : null;
    const text = present ? readText(abs) : null;
    const missing = present && text === null;
    return {
        rel,
        abs,
        exists: text !== null,
        brokenSymlink: Boolean(missing && symlink),
        unreadable: Boolean(missing && !symlink),
        symlink,
        text: text ?? "",
        bytes: text ? Buffer.byteLength(text) : 0,
    };
}
export function copilotCliMcp(root, dir) {
    const relative = path.relative(path.resolve(root), path.resolve(root, dir));
    if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative))
        throw new Error("Directory outside the project");
    const canonicalRoot = fs.realpathSync(root);
    const winners = new Map();
    let current = relative.split(path.sep).join("/") || ".";
    for (;;) {
        for (const file of [".mcp.json", ".github/mcp.json"]) {
            const rel = path.posix.join(current, file);
            const actual = realpathOrNull(path.join(root, rel));
            if (!actual)
                continue;
            const inside = path.relative(canonicalRoot, actual);
            if (path.isAbsolute(inside) || inside.split(path.sep)[0] === "..")
                throw new Error("Linked MCP file outside the project: " + rel);
            const source = readMcpFile(root, rel, ["copilot"], "json");
            if (!source)
                continue;
            if (source.parseError)
                throw new Error("Invalid MCP configuration in " + rel);
            for (const name of source.servers)
                if (!winners.has(name))
                    winners.set(name, rel);
        }
        if (current === ".")
            break;
        current = path.posix.dirname(current);
    }
    return Array.from(winners, ([name, file]) => ({ name, file }));
}
//# sourceMappingURL=scan.js.map