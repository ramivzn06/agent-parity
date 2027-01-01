import fs from "node:fs";
import { createHash } from "node:crypto";
import { explainReport, estimateTokens } from "./explain.js";
import { AGENT_IDS } from "./types.js";
import { appliesIn, localPath, reportTarget, ruleScope } from "./trace.js";
const MAX_COMPARE_BYTES = 4 * 1024 * 1024;
// Keep content out of the report. Compare only exact, non-empty paragraphs
// from separate files in the same agent's estimated context.
function blocks(root, rel, bytes) {
    const file = localPath(root, rel);
    if (!file || bytes > MAX_COMPARE_BYTES)
        return null;
    try {
        const st = fs.statSync(file);
        if (!st.isFile() || st.size !== bytes)
            return null;
        const content = fs.readFileSync(file, "utf8");
        const parts = content.replaceAll("\r\n", "\n").split(/\n(?:[ \t]*\n)+/);
        const items = [];
        for (const part of parts) {
            const text = part.trim();
            if (!text)
                continue;
            if (parts.length > 1 && text.startsWith("#") && !text.includes("\n"))
                continue;
            items.push({ key: createHash("sha256").update(text).digest("hex"), size: Buffer.byteLength(text) });
        }
        return items;
    }
    catch {
        return null;
    }
}
export function contextReport(root, dir, agents = [...AGENT_IDS]) {
    const target = reportTarget(root, dir, "directory");
    const report = explainReport(root, target, agents);
    const cache = new Map();
    const budgets = report.agents.map((agent) => {
        const sources = [
            ...agent.instructions.filter((f) => (f.role === "loaded" || f.role === "import") && !(agent.id === "copilot" && f.path === "REVIEW.md")),
            ...agent.rules.filter((f) => f.role === "loaded" && f.reason === "always on" && appliesIn(ruleScope(f.path), target)),
        ];
        const seen = new Map(), pairs = new Map();
        const unchecked = [];
        let bytes = 0, duplicated = 0;
        for (const file of sources) {
            bytes += file.bytes;
            const cacheKey = file.path + "\0" + file.bytes;
            if (!cache.has(cacheKey))
                cache.set(cacheKey, blocks(root, file.path, file.bytes));
            const parts = cache.get(cacheKey);
            if (!parts) {
                unchecked.push(file.path);
                continue;
            }
            for (const { key, size } of parts) {
                const first = seen.get(key);
                if (!first) {
                    seen.set(key, file.path);
                    continue;
                }
                if (first === file.path)
                    continue;
                const pair = first + "\0" + file.path;
                const match = pairs.get(pair) ?? { original: first, copy: file.path, bytes: 0 };
                match.bytes += size;
                pairs.set(pair, match);
                duplicated += size;
            }
        }
        const duplicates = Array.from(pairs.values(), (p) => ({ ...p, tokens: estimateTokens(p.bytes) })).sort((a, b) => b.bytes - a.bytes);
        return {
            id: agent.id,
            label: agent.label,
            bytes,
            tokens: estimateTokens(bytes),
            duplicateTokens: estimateTokens(duplicated),
            duplicates,
            unchecked,
            sources: sources.map((f) => ({
                path: f.path,
                bytes: f.bytes,
                tokens: f.tokens,
                ...(f.reason ? { reason: f.reason } : {}),
            })),
        };
    });
    return { schemaVersion: 1, dir: target, agents: budgets };
}
export function formatContext(report) {
    const lines = ["Estimated instruction context · " + report.dir, "", "Agent                Tokens   Repeated"];
    for (const a of report.agents) {
        lines.push(a.label.padEnd(19) + String(a.tokens).padStart(8) + String(a.duplicateTokens).padStart(11));
    }
    lines.push("", "Estimate: UTF-8 bytes / 4. Includes instructions, imports and always-on rules. Excludes conditional rules and chat history.");
    for (const agent of report.agents) {
        if (!agent.duplicates.length && !agent.unchecked.length)
            continue;
        lines.push("", agent.label);
        for (const item of agent.duplicates)
            lines.push("  ~" + item.tokens + " tokens repeated in " + item.copy + " from " + item.original);
        for (const item of agent.unchecked)
            lines.push("  Not checked for repetition: " + item + " (partial, unavailable or over 4 MiB)");
    }
    if (report.agents.some((a) => a.duplicateTokens))
        lines.push("", "Review repeated paragraphs before removing them. Some repetition may be intentional.");
    return lines.join("\n") + "\n";
}
//# sourceMappingURL=context.js.map