import fs from "node:fs";
import path from "node:path";
import { fileSuppressed, lineSuppressed } from "./adopt.js";
import { looksIntentional } from "./parse.js";
import { ignored } from "./fsutil.js";
import { claudeBlocksAgents, loadedInstructionFiles, loadDir } from "./instructions.js";
// Only compare unscoped directives. A heading like "Docs" narrows the
// instructions beneath it, including child sections, until a peer heading.
const GLOBAL_HEADING = /^(?:general|global|rules|instructions|project rules|package managers?|tooling|agents(?:\.md)?|claude(?:\.md)?|gemini(?:\.md)?)$/i;
const DIRECTIVE = /^ {0,3}(?:[-*+] +)?(always use|never use|do not use|must use|must not use) (npm|pnpm|yarn|bun)\.? *$/i;
function directives(body) {
    const lines = body.replace(/^\uFEFF/, "").split(/\r?\n/);
    const found = new Map();
    if (fileSuppressed(lines, "CON01"))
        return found.values();
    let header = lines[0] === "---", fence = "", comment = false, scopedAt = 0;
    for (const [i, s] of lines.entries()) {
        if (header) {
            if (i > 0 && s === "---")
                header = false;
            continue;
        }
        if (fence) {
            const close = s.trim();
            if (close.startsWith(fence) && /^(`+|~+)$/.test(close))
                fence = "";
            continue;
        }
        if (comment || s.includes("<!--")) {
            comment = s.lastIndexOf("-->") <= s.lastIndexOf("<!--");
            continue;
        }
        const mark = /^ {0,3}(`{3,}|~{3,})/.exec(s)?.[1];
        if (mark) {
            fence = mark;
            continue;
        }
        const heading = /^ {0,3}(#{1,6})[ \t]+(.+)$/.exec(s);
        if (heading?.[1] && heading[2]) {
            const depth = heading[1].length;
            if (!scopedAt || depth <= scopedAt)
                scopedAt = GLOBAL_HEADING.test(heading[2].trim()) ? 0 : depth;
            continue;
        }
        if (scopedAt)
            continue;
        const match = DIRECTIVE.exec(s);
        if (!match?.[1] || !match[2])
            continue;
        const tool = match[2].toLowerCase(), ban = /never|not/i.test(match[1]);
        const key = tool + ban;
        if (!found.has(key) && !lineSuppressed(lines, "CON01", i + 1))
            found.set(key, { tool, ban, line: i + 1 });
    }
    return found.values();
}
export function conflicts(scan, agents, ignore, changed) {
    const info = loadDir(scan.root, ".");
    const files = new Map();
    function add(file, agent) {
        if (!agents.includes(agent) || ignored(file, ignore))
            return;
        if (!files.has(file))
            files.set(file, new Set());
        files.get(file)?.add(agent);
    }
    for (const agent of agents) {
        if (!["claude", "codex", "gemini", "cursor", "opencode", "copilot"].includes(agent))
            continue;
        for (const file of loadedInstructionFiles(agent, info, {
            claudeAncestor: claudeBlocksAgents(info),
            geminiNames: scan.geminiContextFiles ?? ["GEMINI.md"],
            codexFallbacks: scan.codexFallbackFilenames,
        })) {
            if (/^(?:AGENTS(?:\.override)?|CLAUDE|GEMINI)\.md$|^\.claude\/CLAUDE\.md$|^\.github\/copilot-instructions\.md$/.test(file))
                add(file, agent);
        }
    }
    for (const r of scan.rules)
        if (r.alwaysOn) {
            if (r.kind === "cursor-mdc" && r.rel.startsWith(".cursor/rules/"))
                add(r.rel, "cursor");
            if (r.kind === "claude-rule" && r.rel.startsWith(".claude/rules/"))
                add(r.rel, "claude");
        }
    const seen = new Set();
    const facts = new Map();
    const changedFacts = new Map();
    const out = [];
    const root = fs.realpathSync(scan.root);
    for (const [file, owners] of [...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
        let body;
        try {
            const real = fs.realpathSync(path.join(root, file));
            const rel = path.relative(root, real);
            if (path.isAbsolute(rel) || rel.split(path.sep)[0] === ".." || seen.has(real))
                continue;
            const stat = fs.statSync(real);
            if (!stat.isFile() || stat.size > 65536)
                continue;
            seen.add(real);
            body = fs.readFileSync(real, "utf8");
        }
        catch {
            continue;
        }
        if (looksIntentional(body))
            continue;
        for (const { line, tool, ban } of directives(body)) {
            const fact = { file, line, ban, agents: [...owners] };
            const isChanged = changed?.has(file);
            const other = (changed && !isChanged ? changedFacts : facts).get(tool + !ban);
            if (other && other.file !== file) {
                const primary = changed && !isChanged ? other : fact;
                const [required, forbidden] = ban ? [other, fact] : [fact, other];
                out.push({
                    id: "CON01",
                    severity: "info",
                    file: primary.file,
                    line: primary.line,
                    agents_affected: [...new Set([...fact.agents, ...other.agents])],
                    message: `${required.file}:${required.line} requires ${tool} but ${forbidden.file}:${forbidden.line} forbids it. Check scope.`,
                });
                if (out.length >= 20)
                    return out;
            }
            if (!facts.has(tool + ban))
                facts.set(tool + ban, fact);
            if (isChanged && !changedFacts.has(tool + ban))
                changedFacts.set(tool + ban, fact);
        }
    }
    return out;
}
//# sourceMappingURL=conflicts.js.map