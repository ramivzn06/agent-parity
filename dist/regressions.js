import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { analyze } from "./report.js";
import { explainReport } from "./explain.js";
import { fingerprint } from "./adopt.js";
const limit = 128 * 1024 * 1024;
// Read Git objects directly. No checkout, filters, hooks or repository scripts.
function snapshot(root, ref, dest) {
    const git = (args, input) => execFileSync("git", ["-C", root, ...args], { input, stdio: ["pipe", "pipe", "pipe"], maxBuffer: limit });
    const rev = git(["rev-parse", "--verify", "--end-of-options", ref + "^{commit}"])
        .toString()
        .trim();
    const tree = git(["ls-tree", "-rlz", rev, "--", "."]).toString().split("\0").filter(Boolean);
    let bytes = 0;
    const files = tree.flatMap((entry) => {
        const pos = entry.indexOf("\t"), [mode, kind, id, size] = entry.slice(0, pos).trim().split(/\s+/);
        if (kind !== "blob")
            return [];
        const file = entry.slice(pos + 1);
        if (!id ||
            !size ||
            !file ||
            file
                .split("/")
                .some((part) => !part ||
                part === ".." ||
                part === "." ||
                part.toLowerCase() === ".git" ||
                part.includes("\\") ||
                part.includes(":")))
            throw new Error("Unsupported Git path");
        bytes += Number(size) + 96;
        if (bytes > limit)
            throw new Error("Snapshot exceeds 128 MiB. Compare a smaller project subdirectory.");
        return [{ file, id, link: mode === "120000" }];
    });
    const data = git(["cat-file", "--batch"], files.map((f) => f.id + "\n").join(""));
    let cursor = 0;
    const links = [];
    for (const item of files) {
        const end = data.indexOf(10, cursor);
        const [id, type, size] = data.toString("utf8", cursor, end).split(" ");
        if (id !== item.id || type !== "blob" || !size)
            throw new Error("Incomplete Git snapshot");
        const content = data.subarray(end + 1, end + 1 + Number(size));
        cursor = end + 2 + Number(size);
        const abs = path.join(dest, item.file);
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        if (item.link)
            links.push({ file: abs, target: content.toString() });
        else
            fs.writeFileSync(abs, content, { flag: "wx" });
    }
    for (const { file, target } of links) {
        const rel = path.relative(dest, path.resolve(path.dirname(file), target));
        if (path.isAbsolute(target) || path.isAbsolute(rel) || rel.split(path.sep)[0] === "..")
            throw new Error("Cannot compare external link: " + path.relative(dest, file));
        fs.symlinkSync(target, file);
    }
    for (const { file } of links) {
        const rel = path.relative(fs.realpathSync(dest), fs.realpathSync.native(file));
        if (path.isAbsolute(rel) || rel.split(path.sep)[0] === "..")
            throw new Error("Link escapes Git snapshot");
    }
    return rev;
}
function sources(root, agents, dir) {
    return explainReport(root, dir, agents).agents.map((agent) => ({
        id: agent.id,
        label: agent.label,
        files: [
            ...new Set([
                ...agent.instructions.filter((x) => x.role === "loaded" || x.role === "import").map((x) => x.path),
                ...agent.rules.filter((x) => x.role === "loaded" && x.reason === "always on").map((x) => x.path),
                ...agent.skills.map((x) => "skill:" + x),
                ...agent.mcp.flatMap((m) => m.servers.map((x) => "mcp:" + x)),
            ]),
        ].sort(),
    }));
}
function key(f) {
    return f.severity + "\0" + fingerprint(f);
}
function delta(a, b) {
    const known = new Set(a.findings.map(key));
    return b.findings
        .filter((f) => !known.has(key(f)))
        .map(({ id, severity, file, message, agents_affected }) => ({ id, severity, file, message, agents_affected }));
}
export function compareRevisions(root, base, head, options = {}, dir = ".") {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), "agent-parity-diff-"));
    try {
        if (!base || base.startsWith("-") || head?.startsWith("-"))
            throw new Error("Expected a Git revision.");
        const beforeRoot = path.join(parent, "before"), afterRoot = head ? path.join(parent, "after") : root;
        fs.mkdirSync(beforeRoot);
        if (head)
            fs.mkdirSync(afterRoot);
        const baseSha = snapshot(root, base, beforeRoot);
        const headSha = head ? snapshot(root, head, afterRoot) : null;
        const opts = { ...options, baseline: false };
        const before = analyze(beforeRoot, opts).report, after = analyze(afterRoot, opts).report;
        const ids = [...new Set([...Object.keys(before.agents), ...Object.keys(after.agents)])];
        const old = sources(beforeRoot, ids, dir);
        const agents = sources(afterRoot, ids, dir).map((current, i) => {
            const previous = old[i].files;
            return {
                id: current.id,
                label: current.label,
                before: previous.length,
                after: current.files.length,
                lost: previous.filter((x) => !current.files.includes(x)),
                gained: current.files.filter((x) => !previous.includes(x)),
            };
        });
        return {
            schemaVersion: 1,
            base: baseSha,
            head: headSha ?? "working tree",
            dir,
            before: before.score,
            after: after.score,
            agents,
            introduced: delta(before, after),
            resolved: delta(after, before),
        };
    }
    catch (e) {
        if (e instanceof Error && "status" in e)
            throw new Error("Cannot read Git revisions. Fetch both refs and run inside the project.");
        throw e;
    }
    finally {
        fs.rmSync(parent, { recursive: true, force: true });
    }
}
export function formatRegressions(r) {
    const out = [
        `Agent parity · ${r.base.slice(0, 8)} → ${r.head === "working tree" ? r.head : r.head.slice(0, 8)}`,
        `Score ${r.before} → ${r.after} · ${r.introduced.length} new · ${r.resolved.length} resolved`,
        "",
        "Visible sources (instructions, always-on rules, skills and MCP names)",
    ];
    for (const a of r.agents) {
        out.push(`${a.label}: ${a.before} → ${a.after}`);
        for (const f of a.lost)
            out.push("  Lost: " + f);
        for (const f of a.gained)
            out.push("  Added: " + f);
    }
    for (const [label, items] of [
        ["New", r.introduced],
        ["Resolved", r.resolved],
    ])
        for (const f of items)
            out.push(`${label} · ${f.id} · ${f.file} · ${f.message}`);
    return out.join("\n") + "\n";
}
//# sourceMappingURL=regressions.js.map