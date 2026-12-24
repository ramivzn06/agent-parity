import path from "node:path";
import { markdownImports } from "./parse.js";
import { isFile, realpathOrNull } from "./fsutil.js";
import { readInstruction } from "./scan.js";
export function loadDir(root, dir) {
    const prefix = dir === "." ? "" : `${dir}/`;
    return {
        dir,
        agents: readInstruction(root, `${prefix}AGENTS.md`),
        agentsOverride: readInstruction(root, `${prefix}AGENTS.override.md`),
        claude: readInstruction(root, `${prefix}CLAUDE.md`),
        claudeDot: readInstruction(root, `${prefix}.claude/CLAUDE.md`),
        gemini: readInstruction(root, `${prefix}GEMINI.md`),
        copilot: dir === "." ? readInstruction(root, ".github/copilot-instructions.md") : null,
    };
}
export function claudeFile(info) {
    if (info.claude.exists || info.claude.brokenSymlink)
        return info.claude;
    if (info.claudeDot.exists || info.claudeDot.brokenSymlink)
        return info.claudeDot;
    return null;
}
export function sameTarget(a, b) {
    if (!a.exists || !b.exists)
        return false;
    const ra = realpathOrNull(a.abs);
    const rb = realpathOrNull(b.abs);
    return ra !== null && rb !== null && ra === rb;
}
export function importsAgents(root, file, depth = 0, seen = new Set()) {
    if (!file.exists || depth > 4)
        return false;
    const real = realpathOrNull(file.abs) ?? file.abs;
    if (seen.has(real))
        return false;
    seen.add(real);
    for (const imp of markdownImports(file.text)) {
        const resolved = path.resolve(path.dirname(file.abs), imp.path);
        if (path.basename(resolved) === "AGENTS.md" && isFile(resolved))
            return true;
        if (isFile(resolved)) {
            const nested = readInstruction(root, path.relative(root, resolved));
            if (importsAgents(root, nested, depth + 1, seen))
                return true;
        }
    }
    return false;
}
export function brokenImports(root, file) {
    if (!file.exists)
        return [];
    const broken = [];
    for (const imp of markdownImports(file.text)) {
        if (imp.path.startsWith("http://") || imp.path.startsWith("https://"))
            continue;
        // Scoped package names such as @n8n/design-system are not file imports.
        // Claude Code imports name a file, usually with an extension.
        // https://code.claude.com/docs/en/memory
        if (!/\.[A-Za-z0-9]+$/.test(imp.path) && !imp.path.includes("/"))
            continue;
        if (!/\.[A-Za-z0-9]+$/.test(path.basename(imp.path)))
            continue;
        const resolved = imp.path.startsWith("~")
            ? null
            : path.resolve(path.dirname(file.abs), imp.path);
        if (resolved === null)
            continue;
        if (!isFile(resolved) && !realpathOrNull(resolved))
            broken.push(imp);
    }
    void root;
    return broken;
}
export function prosePointsAtAgents(file) {
    if (!file.exists)
        return false;
    if (!file.text.includes("AGENTS.md"))
        return false;
    return !markdownImports(file.text).some((imp) => path.basename(imp.path) === "AGENTS.md");
}
/** Instruction files an agent loads for a directory, using repository defaults only. */
export function loadedInstructionFiles(agent, info, opts) {
    const files = [];
    const claude = claudeFile(info);
    switch (agent) {
        case "claude": {
            // https://code.claude.com/docs/en/memory
            if (claude?.exists)
                files.push(claude.rel);
            else if (!opts.claudeAncestor && info.agents.exists)
                files.push(info.agents.rel);
            break;
        }
        case "codex": {
            // https://learn.chatgpt.com/docs/agent-configuration/agents-md
            if (info.agentsOverride.exists)
                files.push(info.agentsOverride.rel);
            else if (info.agents.exists)
                files.push(info.agents.rel);
            else if (claude?.exists && opts.codexFallbacks.includes("CLAUDE.md"))
                files.push(claude.rel);
            break;
        }
        case "cursor": {
            // https://cursor.com/docs/rules
            if (info.agents.exists)
                files.push(info.agents.rel);
            break;
        }
        case "copilot": {
            // https://docs.github.com/en/copilot/reference/custom-instructions-support
            if (info.copilot?.exists)
                files.push(info.copilot.rel);
            if (info.agents.exists)
                files.push(info.agents.rel);
            else if (info.dir === "." && claude?.exists)
                files.push(claude.rel);
            else if (info.dir === "." && info.gemini.exists)
                files.push(info.gemini.rel);
            break;
        }
        case "gemini": {
            // Default filename is GEMINI.md unless .gemini/settings.json sets context.fileName.
            // https://geminicli.com/docs/cli/gemini-md/
            for (const name of opts.geminiNames) {
                if (name === "GEMINI.md" && info.gemini.exists)
                    files.push(info.gemini.rel);
                if (name === "AGENTS.md" && info.agents.exists)
                    files.push(info.agents.rel);
                if (name === "CLAUDE.md" && claude?.exists)
                    files.push(claude.rel);
            }
            break;
        }
        case "opencode": {
            // https://opencode.ai/docs/instructions/
            if (info.agents.exists)
                files.push(info.agents.rel);
            else if (claude?.exists)
                files.push(claude.rel);
            break;
        }
        case "windsurf": {
            // Devin CLI reads AGENTS.md and CLAUDE.md as always-on rules, plus legacy .windsurfrules.
            // https://docs.devin.ai/cli/extensibility/rules
            if (info.agents.exists)
                files.push(info.agents.rel);
            if (claude?.exists)
                files.push(claude.rel);
            break;
        }
        default: {
            const exhaustive = agent;
            return exhaustive;
        }
    }
    return files;
}
//# sourceMappingURL=instructions.js.map