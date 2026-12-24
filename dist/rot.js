import path from "node:path";
import { explainReport } from "./explain.js";
import { isFile, lexists, readText } from "./fsutil.js";
import { loadDir } from "./instructions.js";
import { parseJsonc } from "./parse.js";
import { AGENT_IDS } from "./types.js";
const EXAMPLE_FENCE = /example|sample|e\.g\.|for instance|illustration/i;
function packageScripts(root) {
    const abs = path.join(root, "package.json");
    if (!isFile(abs))
        return null;
    try {
        const parsed = parseJsonc(readText(abs) ?? "{}");
        if (!parsed || typeof parsed !== "object")
            return new Set();
        const scripts = parsed.scripts;
        if (!scripts || typeof scripts !== "object")
            return new Set();
        return new Set(Object.keys(scripts));
    }
    catch {
        return new Set();
    }
}
function skipPath(ref) {
    if (!ref || ref.length < 3)
        return true;
    if (/^https?:\/\//i.test(ref) || ref.startsWith("mailto:"))
        return true;
    if (ref.includes("*") || ref.includes("?") || ref.includes("<") || ref.includes(">") || ref.includes("{"))
        return true;
    if (ref.includes("${") || ref.includes("$(") || ref.startsWith("~"))
        return true;
    if (ref.startsWith("@") || ref.includes("://"))
        return true;
    if (ref.startsWith("$") || ref.includes("$") || ref.startsWith("/"))
        return true;
    if (ref.includes(":"))
        return true;
    if (ref.startsWith(".") && !ref.startsWith("./") && !ref.startsWith("../") && !ref.includes("/"))
        return true;
    if (ref.includes("node_modules/") || ref.startsWith("node_modules"))
        return true;
    if (/\s/.test(ref))
        return true;
    if (/^(?:npm|pnpm|yarn|npx|node|git|cd|python|pip)\b/.test(ref))
        return true;
    // Bare filenames are too noisy in real instruction files.
    if (!ref.includes("/") && !ref.includes("\\"))
        return true;
    // Package export shorthands such as ./module are not repository paths.
    if (/^\.\/[^./]+$/.test(ref))
        return true;
    return false;
}
function existsRef(root, fromFile, ref) {
    const posix = ref.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/$/, "");
    const start = path.posix.dirname(fromFile);
    const bases = [root];
    let current = start === "." ? root : path.join(root, start);
    while (true) {
        bases.push(current);
        if (current === root)
            break;
        const parent = path.dirname(current);
        if (parent === current)
            break;
        current = parent;
    }
    const suffixes = ["", ".ts", ".js", ".mjs", ".md", ".json"];
    if (bases.some((base) => suffixes.some((suffix) => lexists(path.join(base, posix + suffix)))))
        return true;
    // A shorthand such as graph/ often names a directory deeper in the same package.
    const head = posix.split("/").filter((part) => part !== "..")[0] ?? "";
    const anchored = Boolean(head) && bases.some((base) => lexists(path.join(base, head)));
    if (!anchored && !ref.startsWith("./") && !ref.startsWith("../"))
        return true;
    return false;
}
function stripExampleFences(text) {
    return text.replace(/```([^\n`]*)\n([\s\S]*?)```/g, (block, info, body) => {
        if (EXAMPLE_FENCE.test(info) || EXAMPLE_FENCE.test(body.slice(0, 80))) {
            return block.replace(/[^\n]/g, " ");
        }
        return block;
    });
}
function instructionFiles(scan) {
    const files = new Set();
    for (const dir of scan.instructionDirs.length > 0 ? scan.instructionDirs : ["."]) {
        const info = loadDir(scan.root, dir);
        for (const file of [
            info.agents,
            info.agentsOverride,
            info.claude,
            info.claudeDot,
            info.claudeLocal,
            info.gemini,
            info.copilot,
            info.agentMd,
        ]) {
            if (file?.exists)
                files.add(file.rel);
        }
    }
    if (scan.reviewMd)
        files.add("REVIEW.md");
    for (const rel of scan.openCodeInstructions) {
        if (isFile(path.join(scan.root, rel)))
            files.add(rel);
    }
    return [...files];
}
export function findMissingRefs(scan) {
    const scripts = packageScripts(scan.root);
    const out = [];
    const seen = new Set();
    for (const rel of instructionFiles(scan)) {
        const text = readText(path.join(scan.root, rel));
        if (text === null)
            continue;
        const stripped = stripExampleFences(text);
        const lines = stripped.split(/\r?\n/);
        lines.forEach((line, idx) => {
            const ticks = /`([^`\n]+)`/g;
            let match;
            while ((match = ticks.exec(line))) {
                const raw = (match[1] ?? "").trim();
                const script = /^(?:npm|pnpm|yarn)\s+run\s+([A-Za-z0-9:_-]+)$/.exec(raw);
                const negated = /\b(?:no|not|never|without|deliberately)\b/i.test(line);
                if (script?.[1] && scripts && !scripts.has(script[1]) && !negated) {
                    const key = `${rel}\0script\0${script[1]}`;
                    if (!seen.has(key)) {
                        seen.add(key);
                        out.push({ file: rel, line: idx + 1, ref: script[1], kind: "script" });
                    }
                    continue;
                }
                if (skipPath(raw))
                    continue;
                if (existsRef(scan.root, rel, raw))
                    continue;
                const key = `${rel}\0path\0${raw}`;
                if (seen.has(key))
                    continue;
                seen.add(key);
                out.push({ file: rel, line: idx + 1, ref: raw, kind: "path" });
            }
        });
    }
    return out;
}
function codexChain(scan) {
    const files = [];
    const dirs = [".", ...scan.instructionDirs.filter((dir) => dir !== ".")];
    // Root-to-leaf order for the deepest chain is computed per directory below.
    void dirs;
    const root = loadDir(scan.root, ".");
    if (root.agentsOverride.exists && root.agentsOverride.text.trim()) {
        files.push({ file: root.agentsOverride.rel, bytes: root.agentsOverride.bytes });
    }
    else if (root.agents.exists && root.agents.text.trim()) {
        files.push({ file: root.agents.rel, bytes: root.agents.bytes });
    }
    return files;
}
function chainTo(scan, dir) {
    const parts = dir === "." ? [] : dir.split("/");
    const out = codexChain(scan);
    let current = ".";
    for (const part of parts) {
        current = current === "." ? part : `${current}/${part}`;
        const info = loadDir(scan.root, current);
        if (info.agentsOverride.exists && info.agentsOverride.text.trim()) {
            out.push({ file: info.agentsOverride.rel, bytes: info.agentsOverride.bytes });
        }
        else if (info.agents.exists && info.agents.text.trim()) {
            out.push({ file: info.agents.rel, bytes: info.agents.bytes });
        }
    }
    return out;
}
export function codexTruncation(scan) {
    const budget = scan.codexDocMaxBytes;
    let worst = null;
    const dirs = scan.instructionDirs.length > 0 ? scan.instructionDirs : ["."];
    for (const dir of dirs) {
        const chain = chainTo(scan, dir);
        let used = 0;
        for (const file of chain) {
            if (used >= budget) {
                const overflow = file.bytes;
                if (!worst || overflow > worst.overflow)
                    worst = { file: file.file, overflow, budget };
                continue;
            }
            if (used + file.bytes > budget) {
                const overflow = used + file.bytes - budget;
                if (!worst || overflow > worst.overflow)
                    worst = { file: file.file, overflow, budget };
            }
            used += file.bytes;
        }
    }
    return worst;
}
export function checkRot(scan, tokenBudget = 8000, agents = [...AGENT_IDS]) {
    const findings = [];
    const missing = findMissingRefs(scan);
    const byFile = new Map();
    for (const item of missing) {
        const list = byFile.get(item.file) ?? [];
        list.push(item);
        byFile.set(item.file, list);
    }
    for (const [file, items] of byFile) {
        const paths = items.filter((item) => item.kind === "path");
        const scripts = items.filter((item) => item.kind === "script");
        const bits = [];
        if (paths.length) {
            bits.push(`${paths.length} path${paths.length === 1 ? "" : "s"} not on disk: ${paths
                .slice(0, 4)
                .map((item) => item.ref)
                .join(", ")}${paths.length > 4 ? ", …" : ""}`);
        }
        if (scripts.length) {
            bits.push(`${scripts.length} package script${scripts.length === 1 ? "" : "s"} missing: ${scripts
                .slice(0, 4)
                .map((item) => item.ref)
                .join(", ")}${scripts.length > 4 ? ", …" : ""}`);
        }
        const finding = {
            id: "INS11",
            severity: "warn",
            file,
            agents_affected: [...AGENT_IDS],
            message: `${file} refers to ${bits.join("; ")}.`,
            fix: { kind: "manual", diff: "" },
        };
        if (items[0]?.line)
            finding.line = items[0].line;
        findings.push(finding);
    }
    const explained = explainReport(scan.root, ".");
    const over = explained.agents.filter((agent) => agents.includes(agent.id) && agent.tokens > tokenBudget);
    if (over.length > 0) {
        const worst = over.reduce((best, agent) => (agent.tokens > best.tokens ? agent : best));
        findings.push({
            id: "INS12",
            severity: "warn",
            file: worst.instructions.find((file) => file.role === "loaded")?.path ?? "AGENTS.md",
            agents_affected: over.map((agent) => agent.id),
            message: `${over.map((agent) => agent.label).join(", ")} load about ${worst.tokens} instruction tokens at the repository root, over the ${tokenBudget} token budget.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    if (agents.includes("codex")) {
        const cut = codexTruncation(scan);
        if (cut) {
            findings.push({
                id: "INS12",
                severity: "warn",
                file: cut.file,
                agents_affected: ["codex"],
                message: `Codex truncates ${cut.file} by ${cut.overflow} bytes because the AGENTS.md chain exceeds project_doc_max_bytes (${cut.budget}).`,
                fix: { kind: "manual", diff: "" },
            });
        }
    }
    return findings;
}
//# sourceMappingURL=rot.js.map