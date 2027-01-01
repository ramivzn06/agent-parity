import fs from "node:fs";
import path from "node:path";
import { fileSuppressed, lineSuppressed } from "./adopt.js";
import { looksIntentional } from "./parse.js";
import { ignored } from "./fsutil.js";
import { claudeBlocksAgents, loadedInstructionFiles, loadDir } from "./instructions.js";
import { paraphrase } from "./semantic.js";
import { AGENT_IDS } from "./types.js";
const GLOBAL_HEADING = /^(?:general|global|rules|instructions|project rules|package managers?|tooling|agents(?:\.md)?|claude(?:\.md)?|gemini(?:\.md)?|runtime|versions?|testing|tests?|formatting|git|branches|commits?|pre-commit|files?|development|règles|consignes)$/i;
function parseDirective(text) {
    const parts = /^(?:(always|never|do not|must|must not|only) )?(use|run|format with|work on|commit to|push to|edit|modify|change|update) (.+)$/i.exec(text);
    if (!parts)
        return;
    const [, prefix = "", action = "", target = ""] = parts;
    const ban = /never|not/i.test(prefix);
    const exclusive = /^only$/i.test(prefix) || /^only | only$/i.test(target);
    if (ban && exclusive)
        return;
    const verb = action.toLowerCase(), arg = target.replace(/^only | only$/gi, "");
    const rule = (id, group, value) => ({ id, group, value, ban, exclusive });
    if (verb === "use") {
        if (prefix && /^(npm|pnpm|yarn|bun)$/i.test(arg))
            return rule("CON01", "manager", arg.toLowerCase());
        const runtime = /^(node(?:\.js)?|python) (?:version )?v?(\d{1,3}(?:\.\d{1,4}){0,2})$/i.exec(arg);
        if (runtime) {
            const name = /^node/i.test(runtime[1]) ? "Node.js" : "Python";
            return rule("CON02", name, name + " " + runtime[2]);
        }
    }
    if (verb === "run" || verb === "use") {
        if (/^(?:(?:npm|pnpm|yarn|bun) (?:run )?test(?::[\w-]+)?|pytest|python -m pytest|vitest(?: run)?|jest|cargo test|go test \.\/\.\.\.)$/.test(arg))
            return rule("CON03", "test", arg);
    }
    if (verb === "use" || verb === "format with") {
        const formatter = /^(prettier|biome|black|ruff|gofmt|rustfmt)(?: for formatting)?$/i.exec(arg);
        if (formatter)
            return rule("CON04", "formatter", formatter[1].toLowerCase());
    }
    if (["work on", "commit to", "push to", "use"].includes(verb)) {
        const branch = /^(?:the )?(?:branch )?([\w./-]+?)(?: branch)?$/i.exec(arg);
        if (branch && (verb !== "use" || /\bbranch\b/i.test(arg)))
            return rule("CON05", verb, verb + " branch " + branch[1]);
    }
    if (["edit", "modify", "change", "update"].includes(verb) &&
        !exclusive &&
        /^[\w./@*-]+$/.test(arg) &&
        /[./]|^(?:Makefile|Dockerfile|LICENSE|README)$/.test(arg))
        return rule("CON06", "edit:" + arg.replace(/^\.\//, ""), "editing " + arg.replace(/^\.\//, ""));
    if (verb === "run" && !exclusive) {
        const commit = /^(?:the )?(tests|lint|checks|typecheck|validation|(?:npm|pnpm|bun|yarn) (?:run )?(?:test|lint|check|typecheck)) before (?:each |every |a )?commit(?:ting)?$/i.exec(arg);
        if (commit)
            return rule("CON07", "commit:" + commit[1].toLowerCase(), commit[1].toLowerCase() + " before committing");
    }
    return;
}
function disagrees(a, b) {
    if (a.ban && b.ban)
        return false;
    if (a.id === "CON02") {
        const x = a.value.split(" ")[1].split("."), y = b.value.split(" ")[1].split(".");
        const overlap = x.every((v, i) => y[i] === undefined || y[i] === v);
        if (a.ban !== b.ban)
            return overlap && (a.ban ? x.length <= y.length : y.length <= x.length);
        return !overlap;
    }
    if (a.ban !== b.ban)
        return a.value === b.value;
    return a.value !== b.value && (a.exclusive || b.exclusive);
}
function directives(body, semantic) {
    const lines = body.replace(/^\uFEFF/, "").split(/\r?\n/);
    const found = new Map();
    const disabled = new Map();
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
        if (!/^ {0,3}[^\s]/.test(s) || s.length > 512)
            continue;
        const raw = s
            .trim()
            .replace(/^[-*+] +/, "")
            .replace(/\.$/, "");
        if (raw.startsWith("`"))
            continue;
        const text = raw.replace(/`([^`]+)`/g, "$1").replace(/ +/g, " ");
        let parsed = parseDirective(text);
        const inferred = !parsed;
        if (!parsed && semantic)
            parsed = parseDirective(paraphrase(text) ?? "");
        if (!parsed)
            continue;
        const { id, group, value, ban, exclusive } = parsed;
        if (!disabled.has(id))
            disabled.set(id, fileSuppressed(lines, id));
        if (disabled.get(id) || lineSuppressed(lines, id, i + 1))
            continue;
        const key = JSON.stringify([id, group, value, ban, exclusive]);
        if (!found.has(key))
            found.set(key, { ...parsed, line: i + 1, inferred });
    }
    return found.values();
}
function remember(index, key, fact) {
    const bucket = index.get(key) ?? new Map();
    const signature = JSON.stringify([fact.value, fact.ban, fact.exclusive]);
    if (!bucket.has(signature))
        bucket.set(signature, fact);
    index.set(key, bucket);
}
function description(a, b) {
    const at = (f) => f.file + ":" + f.line;
    const requirement = (f) => (f.exclusive ? "only " : "") + f.value;
    const [first, second] = a.ban ? [b, a] : [a, b];
    const other = second.ban && first.value === second.value ? "forbids it" : "";
    const conclusion = other || (second.ban ? "forbids " : "requires ") + requirement(second);
    return (at(first) +
        " requires " +
        requirement(first) +
        " but " +
        at(second) +
        " " +
        conclusion +
        ". " +
        (a.inferred || b.inferred ? "Possible conflict inferred from phrasing. " : "") +
        "Check scope.");
}
export function conflicts(scan, agents, ignore, changed, semantic = false) {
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
        if (!AGENT_IDS.some((id) => id === agent))
            continue;
        for (const file of loadedInstructionFiles(agent, info, {
            claudeAncestor: claudeBlocksAgents(info),
            geminiNames: scan.geminiContextFiles ?? ["GEMINI.md"],
            codexFallbacks: scan.codexFallbackFilenames,
        })) {
            if (/^(?:AGENTS(?:\.override)?|AGENT|CLAUDE|GEMINI)\.md$|^\.claude\/(?:CLAUDE|AGENTS)\.md$|^\.github\/copilot-instructions\.md$/.test(file) ||
                (agent === "gemini" && /^[^/]+\.md$/i.test(file) && !/\.local\.md$/i.test(file)))
                add(file, agent);
        }
    }
    const hasDevinGlobal = scan.rules.some((r) => r.rel === ".devin/global_rules.md");
    for (const r of scan.rules) {
        if (!r.alwaysOn)
            continue;
        if (r.rel === ".windsurf/global_rules.md" && hasDevinGlobal)
            continue;
        if (r.kind === "cursor-mdc" && r.rel.startsWith(".cursor/rules/")) {
            add(r.rel, "cursor");
            add(r.rel, "windsurf");
        }
        if (r.kind === "claude-rule" && r.rel.startsWith(".claude/rules/")) {
            add(r.rel, "claude");
            add(r.rel, "windsurf");
        }
        if (r.kind === "cursorrules" && r.rel === ".cursorrules")
            add(r.rel, "cursor");
        if (r.rel === ".windsurfrules" || /^\.(devin|windsurf)\/(rules\/.+|global_rules)\.md$/.test(r.rel))
            add(r.rel, "windsurf");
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
        const additions = [];
        const isChanged = changed?.has(file);
        for (const entry of directives(body, semantic)) {
            const fact = { ...entry, file, agents: [...owners] };
            const index = changed && !isChanged ? changedFacts : facts;
            const key = fact.id + ":" + fact.group;
            const bucket = index.get(key);
            if (bucket) {
                for (const other of bucket.values()) {
                    if (!disagrees(other, fact))
                        continue;
                    const primary = changed && !isChanged ? other : fact;
                    out.push({
                        id: fact.id,
                        severity: "info",
                        file: primary.file,
                        line: primary.line,
                        agents_affected: [...new Set([...fact.agents, ...other.agents])],
                        message: description(other, fact),
                    });
                    if (out.length >= 20)
                        return out;
                    break;
                }
            }
            additions.push(fact);
        }
        // A directive is never compared with another line in its own file.
        for (const fact of additions) {
            const key = fact.id + ":" + fact.group;
            remember(facts, key, fact);
            if (isChanged)
                remember(changedFacts, key, fact);
        }
    }
    return out;
}
//# sourceMappingURL=conflicts.js.map