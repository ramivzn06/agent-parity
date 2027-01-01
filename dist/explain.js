import fs from "node:fs";
import path from "node:path";
import { markdownImports } from "./parse.js";
import { claudeBlocksAgents, claudeFile, loadDir, loadedInstructionFiles, sameTarget } from "./instructions.js";
import { ignoreSummary } from "./ignore.js";
import { discoverExtensions } from "./extensions.js";
import { extendedInstructionFiles, isExtendedAgent } from "./extended.js";
import { PROFILES, skillVisibleTo } from "./profiles.js";
import { copilotCliMcp, scanRepo } from "./scan.js";
import { AGENT_IDS } from "./types.js";
import { isFile, readText, relPosix } from "./fsutil.js";
/** Rough token estimate: UTF-8 bytes / 4. Not a tokenizer. */
export function estimateTokens(bytes) {
    return Math.ceil(bytes / 4);
}
function fileSize(root, rel) {
    try {
        const st = fs.statSync(path.join(root, rel));
        return st.isFile() ? st.size : 0;
    }
    catch {
        return 0;
    }
}
function explainFile(root, rel, role, reason) {
    const bytes = fileSize(root, rel);
    const file = { path: rel, bytes, tokens: estimateTokens(bytes), role };
    if (reason)
        file.reason = reason;
    return file;
}
function ancestorDirs(dir) {
    if (dir === ".")
        return ["."];
    const parts = dir.split("/");
    const out = ["."];
    let current = ".";
    for (const part of parts) {
        current = current === "." ? part : `${current}/${part}`;
        out.push(current);
    }
    return out;
}
function claudeAncestor(root, dir) {
    for (const current of ancestorDirs(dir)) {
        if (claudeBlocksAgents(loadDir(root, current)))
            return true;
    }
    return false;
}
function expandImports(root, rel, depth, seen, limit) {
    if (depth >= limit)
        return [];
    const abs = path.join(root, rel);
    const text = readText(abs);
    if (text === null)
        return [];
    const out = [];
    for (const imp of markdownImports(text)) {
        if (imp.path.startsWith("http://") || imp.path.startsWith("https://"))
            continue;
        const resolved = path.resolve(path.dirname(abs), imp.path);
        const child = relPosix(root, resolved);
        if (child.startsWith("..") || seen.has(child) || !isFile(resolved))
            continue;
        seen.add(child);
        out.push(explainFile(root, child, "import", `imported from ${rel}`));
        out.push(...expandImports(root, child, depth + 1, seen, limit));
    }
    return out;
}
function rulesFor(scan, agent, root) {
    return scan.rules
        .filter((rule) => {
        switch (agent) {
            case "cursor":
                return rule.kind === "cursor-mdc" || rule.kind === "cursorrules";
            case "claude":
                return rule.kind === "claude-rule";
            case "copilot":
                return rule.kind === "copilot-path";
            case "windsurf":
                if (rule.rel === ".windsurf/global_rules.md" && scan.rules.some((r) => r.rel === ".devin/global_rules.md"))
                    return false;
                return (rule.kind === "windsurfrules" ||
                    rule.kind === "windsurf-rule" ||
                    rule.kind === "devin-rule" ||
                    rule.kind === "cursor-mdc" ||
                    rule.kind === "cursor-md" ||
                    rule.kind === "claude-rule");
            case "codex":
            case "gemini":
            case "opencode":
                return false;
            case "cline":
            case "kiro":
            case "amp":
                return agent === "amp" && rule.kind === "claude-rule";
            case "zed":
                return rule.kind === "cursorrules" || rule.kind === "windsurfrules";
            case "roo":
            case "junie":
            case "jules":
                return false;
            default: {
                const exhaustive = agent;
                return exhaustive;
            }
        }
    })
        .map((rule) => explainFile(root, rule.rel, rule.kind === "cursor-md" && agent === "cursor" ? "ignored" : "loaded", rule.kind === "cursor-md" && agent === "cursor"
        ? "plain .md in .cursor/rules is ignored by the Cursor Agents Window"
        : rule.alwaysOn
            ? "always on"
            : "conditional"));
}
function ignoredFor(agent, root, dir, loaded, geminiNames) {
    const info = loadDir(root, dir);
    const ignored = [];
    const consider = (rel, reason, exists) => {
        if (!exists || loaded.has(rel))
            return;
        ignored.push(explainFile(root, rel, "shadowed", reason));
    };
    switch (agent) {
        case "claude": {
            const claude = claudeFile(info);
            if (claude?.exists && info.agents.exists && !loaded.has(info.agents.rel) && !sameTarget(claude, info.agents)) {
                consider(info.agents.rel, "CLAUDE.md is present, so default Claude Code does not also read AGENTS.md", true);
            }
            break;
        }
        case "codex": {
            if (info.agentsOverride.exists && info.agents.exists) {
                consider(info.agents.rel, "AGENTS.override.md wins in this directory", true);
            }
            if (info.agents.exists && info.agents.text.trim() === "") {
                ignored.push(explainFile(root, info.agents.rel, "ignored", "Codex skips empty instruction files"));
            }
            consider(info.claude.rel, "Codex does not load CLAUDE.md unless it is a fallback filename", info.claude.exists);
            break;
        }
        case "cursor": {
            consider(info.claude.rel, "Cursor loads AGENTS.md, not CLAUDE.md", info.claude.exists);
            break;
        }
        case "gemini": {
            if (!geminiNames.includes("AGENTS.md")) {
                consider(info.agents.rel, "Gemini CLI reads GEMINI.md unless context.fileName lists AGENTS.md", info.agents.exists);
            }
            break;
        }
        case "opencode": {
            if (info.agents.exists)
                consider(info.claude.rel, "OpenCode prefers AGENTS.md over CLAUDE.md", info.claude.exists);
            break;
        }
        case "copilot":
        case "windsurf":
        case "cline":
        case "roo":
        case "kiro":
        case "zed":
        case "junie":
        case "amp":
        case "jules":
            break;
        default: {
            const exhaustive = agent;
            return exhaustive;
        }
    }
    return ignored;
}
export function explainReport(root, target, agents = [...AGENT_IDS]) {
    const abs = path.resolve(root, target);
    const rel = relPosix(root, abs);
    const dir = rel === "." ? "." : rel;
    const scan = scanRepo(root);
    const blocked = claudeAncestor(root, dir);
    const chain = ancestorDirs(dir);
    const result = [];
    for (const agent of agents) {
        const loaded = [];
        const seen = new Set();
        let budget = agent === "codex" ? scan.codexDocMaxBytes : Number.POSITIVE_INFINITY;
        for (const current of agent === "opencode" ? [...chain].reverse() : chain) {
            const info = loadDir(root, current);
            const files = isExtendedAgent(agent)
                ? current === "."
                    ? extendedInstructionFiles(root, agent)
                    : []
                : loadedInstructionFiles(agent, info, {
                    claudeAncestor: blocked,
                    geminiNames: scan.geminiContextFiles ?? ["GEMINI.md"],
                    codexFallbacks: scan.codexFallbackFilenames,
                });
            for (const file of files) {
                if (seen.has(file))
                    continue;
                seen.add(file);
                const entry = explainFile(root, file, "loaded");
                if (agent === "codex") {
                    if (budget <= 0) {
                        loaded.push({ ...entry, role: "ignored", reason: "over Codex project_doc_max_bytes budget" });
                        continue;
                    }
                    if (entry.bytes > budget) {
                        entry.reason = "Codex budget includes only the first " + budget + " of " + entry.bytes + " bytes";
                        entry.bytes = budget;
                        entry.tokens = estimateTokens(budget);
                    }
                    budget -= entry.bytes;
                }
                loaded.push(entry);
                if (agent === "claude" || agent === "gemini") {
                    for (const imported of expandImports(root, file, 0, seen, agent === "claude" ? 4 : 5))
                        loaded.push(imported);
                }
            }
        }
        if (agent === "copilot" && scan.reviewMd && dir === ".") {
            loaded.push(explainFile(root, "REVIEW.md", "loaded", "Copilot code review on GitHub.com"));
        }
        if (agent === "opencode") {
            for (const rel of scan.openCodeInstructions) {
                if (rel.startsWith("http://") || rel.startsWith("https://") || rel.includes("*"))
                    continue;
                if (!isFile(path.join(root, rel)) || seen.has(rel))
                    continue;
                seen.add(rel);
                loaded.push(explainFile(root, rel, "loaded", "opencode.json instructions"));
            }
        }
        const loadedNames = new Set(loaded.filter((file) => file.role === "loaded" || file.role === "import").map((file) => file.path));
        const shadowed = ignoredFor(agent, root, dir, loadedNames, scan.geminiContextFiles ?? ["GEMINI.md"]);
        const rules = rulesFor(scan, agent, root);
        const skills = [
            ...new Set(scan.skillRoots
                .filter((skillRoot) => skillVisibleTo(agent, skillRoot.kind))
                .flatMap((skillRoot) => skillRoot.skills.map((skill) => skill.name))),
        ];
        const mcp = scan.mcp
            .filter((source) => source.agents.includes(agent))
            .map((source) => ({ file: source.file, servers: source.servers }));
        const bytes = [...loaded, ...rules.filter((rule) => rule.role === "loaded")].reduce((sum, file) => sum + (file.role === "ignored" ? 0 : file.bytes), 0);
        let copilotCli;
        if (agent === "copilot") {
            try {
                copilotCli = { servers: copilotCliMcp(root, dir) };
            }
            catch (error) {
                copilotCli = { servers: [], error: error instanceof Error ? error.message : "Cannot resolve CLI servers" };
            }
        }
        result.push({
            ...(copilotCli ? { copilotCli } : {}),
            id: agent,
            label: PROFILES[agent].label,
            instructions: [...loaded, ...shadowed],
            rules,
            skills,
            mcp,
            ignore: ignoreSummary(scan, agent),
            bytes,
            tokens: estimateTokens(bytes),
            docs: PROFILES[agent].docs[0] ?? "",
            extensions: discoverExtensions(root)
                .filter((item) => item.agents.includes(agent))
                .map((item) => `${item.kind}: ${item.rel}`),
        });
    }
    return { dir, agents: result };
}
export function formatExplain(report) {
    const lines = [];
    lines.push(`agent-parity explain · ${report.dir}`);
    lines.push("");
    for (const agent of report.agents) {
        lines.push(agent.label);
        const loaded = agent.instructions.filter((file) => file.role === "loaded" || file.role === "import");
        if (loaded.length === 0)
            lines.push("  instructions: (none in this directory chain)");
        else {
            lines.push("  instructions:");
            loaded.forEach((file, index) => {
                const tag = file.role === "import" ? "import" : `${index + 1}`;
                lines.push(`    ${tag}. ${file.path}  ${file.bytes} B · ≈${file.tokens} tokens${file.reason ? ` · ${file.reason}` : ""}`);
            });
        }
        const hidden = agent.instructions.filter((file) => file.role === "shadowed" || file.role === "ignored");
        for (const file of hidden) {
            lines.push(`  ${file.role}: ${file.path}${file.reason ? ` · ${file.reason}` : ""}`);
        }
        if (agent.rules.length > 0) {
            lines.push("  rules:");
            for (const rule of agent.rules) {
                lines.push(`    ${rule.role}: ${rule.path}  ${rule.bytes} B · ≈${rule.tokens} tokens${rule.reason ? ` · ${rule.reason}` : ""}`);
            }
        }
        else {
            lines.push("  rules: (none loaded by default)");
        }
        lines.push(`  skills: ${agent.skills.length ? agent.skills.join(", ") : "(none)"}`);
        if (agent.mcp.length === 0)
            lines.push("  mcp: (no project config)");
        else {
            for (const source of agent.mcp) {
                lines.push(`  mcp: ${source.file} → ${source.servers.join(", ") || "(none)"}`);
            }
        }
        if (agent.copilotCli && (agent.mcp.length || agent.copilotCli.servers.length || agent.copilotCli.error)) {
            const sources = agent.copilotCli.servers.map(({ name, file }) => name + " (" + file + ")");
            lines.push("  Copilot CLI MCP: " + (agent.copilotCli.error || sources.join(", ") || "(none)"));
        }
        lines.push(`  ignore: ${agent.ignore}`);
        lines.push(`  extensions: ${agent.extensions.length ? agent.extensions.join(", ") : "(none)"}`);
        lines.push(`  context: ${agent.bytes} B · ≈${agent.tokens} tokens`);
        lines.push(`  docs: ${agent.docs}`);
        lines.push("");
    }
    return `${lines.join("\n")}\n`;
}
export function explainDir(root, target, agents = [...AGENT_IDS]) {
    return formatExplain(explainReport(root, target, agents));
}
//# sourceMappingURL=explain.js.map