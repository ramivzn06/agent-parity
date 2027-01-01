import path from "node:path";
import { explainReport } from "./explain.js";
import { isDir, isFile, normalizeUserPath, readText, realpathOrNull, relPosix } from "./fsutil.js";
import { AGENT_IDS } from "./types.js";
function inside(root, abs) {
    const rel = path.relative(root, abs);
    return !path.isAbsolute(rel) && rel.split(path.sep)[0] !== "..";
}
export function localPath(root, rel) {
    const abs = path.resolve(root, rel), base = realpathOrNull(root), target = realpathOrNull(abs);
    return base && target && inside(root, abs) && inside(base, target) ? target : null;
}
export function reportTarget(root, input, kind) {
    const abs = path.resolve(root, normalizeUserPath(input));
    if (!localPath(root, abs) || !(kind === "file" ? isFile(abs) : isDir(abs)))
        throw new Error("Choose an existing " + kind + " inside the repository: " + input);
    return relPosix(root, abs);
}
// A rule in packages/ui/.claude/rules is scoped to packages/ui, never to its siblings.
export function ruleScope(rel) {
    const match = /(?:^|\/)\.(?:claude|github|cursor|windsurf|devin)\//.exec(rel);
    return match ? rel.slice(0, match.index) || "." : path.posix.dirname(rel);
}
export function appliesIn(scope, target) {
    return scope === "." || target === scope || target.startsWith(scope + "/");
}
// Only accept straightforward scalar, inline-list and block-list scopes.
// Unsupported YAML, negation, or complex glob constructs remain uncertain.
function patterns(block, key) {
    const lines = block.split("\n");
    const index = lines.findIndex((line) => line.startsWith(key + ":"));
    if (index < 0)
        return null;
    let value = lines[index].slice(key.length + 1).trim();
    if (!value) {
        const values = [];
        for (const line of lines.slice(index + 1)) {
            if (!line.trim() || line.trimStart().startsWith("#"))
                continue;
            const item = /^\s*-\s+(.+)$/.exec(line);
            if (!item)
                break;
            values.push(item[1]);
        }
        value = values.join(",");
    }
    if (value.length > 4096)
        return null;
    const globs = value
        .replace(/^\[(.*)\]$/, "$1")
        .replace(/["']/g, "")
        .split(/,(?![^{}]*\})/)
        .map((x) => x.trim().replace(/^\.\//, "").replace(/^\//, ""));
    if (globs.length > 64)
        return null;
    const out = [];
    for (const glob of globs) {
        if (!glob ||
            glob.length > 512 ||
            /[!\[\]#()|\\]/.test(glob) ||
            glob.includes("..") ||
            /\*\*/.test(glob
                .split("/")
                .filter((p) => p !== "**")
                .join("/")))
            return null;
        let queue = [glob];
        while (queue.length) {
            const current = queue.pop();
            const group = /\{([^{}]+)\}/.exec(current);
            if (!group) {
                if (/[{}]/.test(current))
                    return null;
                out.push(current);
                continue;
            }
            const choices = group[1].split(",");
            if (choices.length < 2 || choices.includes("") || choices.length + out.length + queue.length > 64)
                return null;
            for (const choice of choices)
                queue.push(current.replace(group[0], () => choice));
        }
    }
    return out;
}
// Match whole segments, then use the same bounded algorithm for * and ?
// within one segment. Never construct a regular expression from user input.
function wildcard(pattern, value, star, equals) {
    let i = 0, j = 0, retry = -1, start = 0;
    while (j < value.length) {
        if (pattern[i] === star) {
            retry = i++;
            start = j;
        }
        else if (i < pattern.length && equals(pattern[i], value[j])) {
            i++;
            j++;
        }
        else if (retry < 0)
            return false;
        else {
            i = retry + 1;
            j = ++start;
        }
    }
    while (pattern[i] === star)
        i++;
    return i === pattern.length;
}
function matches(glob, file) {
    return wildcard(glob.split("/"), file.split("/"), "**", (a, b) => a === b || wildcard([...a], [...b], "*", (c, d) => c === "?" || c === d));
}
function resolveRule(root, file, rule) {
    const rel = rule.path, scope = ruleScope(rel);
    const entry = (status, reason) => ({
        path: rel,
        kind: "rule",
        status,
        reason,
    });
    if (!appliesIn(scope, file))
        return entry("skipped", "outside " + scope);
    if (rule.role !== "loaded")
        return entry("skipped", rule.reason ?? rule.role);
    const abs = localPath(root, rel);
    const text = abs
        ? readText(abs)
            ?.replace(/^\uFEFF/, "")
            .replaceAll("\r\n", "\n")
        : null;
    if (text == null)
        return entry("uncertain", "source unavailable inside the repository");
    const block = text.startsWith("---") ? /^---[ \t]*\n([\s\S]*?)^---[ \t]*$/m.exec(text)?.[1] : undefined;
    if (text.startsWith("---") && block === undefined)
        return entry("uncertain", "incomplete frontmatter");
    if (rule.reason === "always on" && !/^paths:/m.test(block ?? ""))
        return entry("loaded", "always on in " + scope);
    const key = rel.includes(".claude/rules/") ? "paths" : rel.includes(".github/instructions/") ? "applyTo" : "globs";
    if (/^trigger:\s*["']?(manual|model_decision)/m.test(block ?? ""))
        return entry("uncertain", "manual or model-selected rule");
    const globs = patterns(block ?? "", key);
    if (!globs)
        return entry("uncertain", "no supported " + key + " pattern or activation depends on the client");
    const candidate = scope === "." ? file : file.slice(scope.length + 1);
    const matched = globs.find((g) => matches(g, candidate));
    return matched
        ? entry("loaded", key + " matched " + matched + " in " + scope)
        : entry("skipped", key + " did not match " + candidate);
}
export function traceFile(root, file, agents = [...AGENT_IDS]) {
    const target = reportTarget(root, file, "file");
    const result = explainReport(root, path.posix.dirname(target), agents);
    const rules = new Map();
    return {
        schemaVersion: 1,
        file: target,
        agents: result.agents.map((agent) => {
            const byPath = new Map();
            for (const item of agent.instructions) {
                const unavailable = item.role === "ignored" || item.role === "shadowed";
                const special = item.path === "REVIEW.md" && agent.id === "copilot";
                const external = !localPath(root, item.path);
                const status = unavailable ? "skipped" : special || external ? "uncertain" : "loaded";
                if (byPath.has(item.path))
                    continue;
                byPath.set(item.path, {
                    path: item.path,
                    kind: "instruction",
                    status,
                    reason: external
                        ? "source unavailable inside the repository"
                        : (item.reason ?? "selected by " + agent.label + " for " + result.dir),
                });
            }
            for (const rule of agent.rules) {
                // An explicit import can load a rule even if its automatic scope does not match.
                if (byPath.get(rule.path)?.status === "loaded")
                    continue;
                if (!rules.has(rule.path))
                    rules.set(rule.path, resolveRule(root, target, rule));
                byPath.set(rule.path, rules.get(rule.path));
            }
            return { id: agent.id, label: agent.label, entries: [...byPath.values()] };
        }),
    };
}
export function formatTrace(result, explain = false) {
    const rows = new Map();
    for (const agent of result.agents)
        for (const e of agent.entries) {
            if (!rows.has(e.path))
                rows.set(e.path, new Map());
            rows.get(e.path).set(agent.id, e);
        }
    const lines = ["Which instructions apply to " + result.file + "?", ""];
    const widths = result.agents.map((a) => Math.max(3, a.id.length));
    let size = 6;
    for (const name of rows.keys())
        size = Math.max(size, name.length);
    const line = (name, cols) => [name.padEnd(size), ...cols.map((col, i) => col.padEnd(widths[i]))].join("  ").trimEnd();
    if (!rows.size)
        return lines
            .concat("No project instructions or rules found for these agents.", "Preview a shared setup: agent-parity init", "")
            .join("\n");
    lines.push(line("Source", result.agents.map((a) => a.id)));
    for (const [name, states] of rows) {
        lines.push(line(name, result.agents.map((a) => {
            const status = states.get(a.id)?.status;
            return status === "loaded" ? "yes" : status === "uncertain" ? "?" : "no";
        })));
    }
    lines.push("", "Static estimate · yes = selected, no = skipped or not discovered, ? = depends on the client or scope");
    for (const [name, states] of rows) {
        if (!Array.from(states.values()).some((e) => e.status === "loaded" && e.kind === "rule"))
            continue;
        const missing = result.agents.filter((a) => !states.has(a.id) || states.get(a.id)?.status === "skipped");
        if (missing.length) {
            lines.push("Check " + name + " · not selected for " + missing.map((a) => a.label).join(", ") + ".");
            break;
        }
    }
    if (explain) {
        for (const agent of result.agents) {
            lines.push("", agent.label);
            if (!agent.entries.length)
                lines.push("  No matching project sources.");
            for (const e of agent.entries)
                lines.push("  " + e.status + "  " + e.path + " · " + e.reason);
        }
    }
    else
        lines.push("Add --explain to see the import chain and matching patterns.");
    return lines.join("\n") + "\n";
}
//# sourceMappingURL=trace.js.map