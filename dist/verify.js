import fs from "node:fs";
import path from "node:path";
import { ALL_AGENT_IDS } from "./types.js";
import { traceFile, reportTarget, localPath } from "./trace.js";
const filename = "agent-parity.tests.json";
function relative(value) {
    if (typeof value !== "string" ||
        !value.trim() ||
        /[\x00-\x1f\x7f:]/.test(value) ||
        /^[\\/]/.test(value) ||
        value.split(/[\\/]/).includes(".."))
        throw new Error("Expected a repository-relative path without ..");
    const rel = path.posix.normalize(value.replaceAll("\\", "/"));
    if (rel === "." || rel.endsWith("/"))
        throw new Error("Expected a file path");
    return rel;
}
function keys(obj, allowed) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj) || Object.keys(obj).some((k) => !allowed.includes(k)))
        throw new Error("Expected an object with fields " + allowed.join(", "));
}
function list(input) {
    if (input === undefined)
        return [];
    if (!Array.isArray(input) || !input.length || input.some((v) => typeof v !== "string"))
        throw new Error("Expected a non-empty list of strings");
    return [...new Set(input)];
}
function parse(input) {
    keys(input, ["tests"]);
    if (!Array.isArray(input.tests) || !input.tests.length || input.tests.length > 100)
        throw new Error("Provide 1 to 100 tests.");
    return input.tests.map((t, i) => {
        try {
            keys(t, ["file", "agents", "require", "forbid"]);
            const file = relative(t.file), agents = list(t.agents), required = list(t.require).map(relative), forbidden = list(t.forbid).map(relative);
            if (!agents.length || agents.some((a) => !ALL_AGENT_IDS.includes(a)))
                throw new Error("Choose agents from " + ALL_AGENT_IDS.join(", "));
            if (!(required.length + forbidden.length) ||
                required.length + forbidden.length > 50 ||
                required.some((s) => forbidden.includes(s)))
                throw new Error("Choose 1 to 50 sources. Each must be either required or forbidden.");
            return { file, agents: agents, required, forbidden };
        }
        catch (e) {
            throw new Error("Test " + (i + 1) + " · " + e.message);
        }
    });
}
export function initVerification(root, file, agents, source) {
    const input = { tests: [{ file: relative(file), agents, require: [relative(source)] }] };
    parse(input);
    reportTarget(root, input.tests[0].file, "file");
    const dest = path.join(root, filename);
    if (fs.existsSync(dest))
        throw new Error(filename + " already exists. Edit its tests or run agent-parity verify.");
    fs.writeFileSync(dest, JSON.stringify(input, null, 2) + "\n", { flag: "wx" });
}
export function verifyProject(root) {
    const dest = path.join(root, filename);
    if (!fs.existsSync(dest))
        throw new Error("Missing " + filename + ". Start with agent-parity verify --init src/app.ts");
    const stat = fs.lstatSync(dest);
    if (!stat.isFile() || stat.size > 262144)
        throw new Error(filename + " must be a regular file up to 256 KiB.");
    let input;
    try {
        input = JSON.parse(fs.readFileSync(dest, "utf8"));
    }
    catch {
        throw new Error("Cannot read valid JSON from " + filename);
    }
    const results = parse(input).flatMap(({ file, agents, required, forbidden }, index) => {
        const trace = traceFile(root, file, agents);
        return agents.flatMap((agent) => {
            const entries = trace.agents.find((a) => a.id === agent)?.entries;
            if (!entries)
                throw new Error("Trace unavailable for " + agent);
            return [...required, ...forbidden].map((source) => {
                const entry = entries.find((e) => e.path === source);
                const must = required.includes(source);
                const unavailable = !localPath(root, source);
                const status = entry?.status === "uncertain"
                    ? "uncertain"
                    : must
                        ? entry?.status === "loaded"
                            ? "pass"
                            : "missing"
                        : unavailable
                            ? "uncertain"
                            : entry?.status === "loaded"
                                ? "forbidden"
                                : "pass";
                return {
                    test: index + 1,
                    file,
                    agent,
                    source,
                    expect: must ? "require" : "forbid",
                    status,
                    reason: entry?.reason ?? (unavailable ? "Source unavailable inside project" : "Source not selected for this agent"),
                };
            });
        });
    });
    return { schemaVersion: 1, passed: results.every((r) => r.status === "pass"), results };
}
export function formatVerification(report) {
    const issues = report.results.filter((r) => r.status !== "pass");
    const lines = [
        `${report.results.length - issues.length}/${report.results.length} visibility checks passed · static estimate`,
    ];
    for (const r of issues.slice(0, 20)) {
        lines.push(`${r.status.toUpperCase()} · ${r.file} · ${r.agent} · ${r.expect} ${r.source}`, "  " + r.reason);
    }
    if (issues.length > 20)
        lines.push("Full results available with --json.");
    if (issues.some((r) => r.agent === "claude" && r.source === "AGENTS.md" && r.status === "missing"))
        lines.push("Preview import repairs with agent-parity doctor.");
    if (issues.length)
        lines.push("Inspect the first file with agent-parity trace " + JSON.stringify(issues[0].file) + " --explain");
    return lines.join("\n") + "\n";
}
//# sourceMappingURL=verify.js.map