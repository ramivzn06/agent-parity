import path from "node:path";
import fs from "node:fs";
import { parseArgs } from "node:util";
import { loadConfig } from "./config.js";
import { normalizeUserPath } from "./fsutil.js";
import { traceFile, formatTrace } from "./trace.js";
import { contextReport, formatContext } from "./context.js";
import { doctor, undo } from "./doctor.js";
import { compareRevisions, formatRegressions } from "./regressions.js";
import { shouldFail } from "./report.js";
import { AGENT_IDS } from "./types.js";
export async function tool(argv, parseAgents) {
    const cmd = argv[0];
    const { values: v, positionals: p } = parseArgs({
        args: argv.slice(1),
        allowPositionals: true,
        strict: true,
        options: {
            init: { type: "string" },
            require: { type: "string" },
            agents: { type: "string" },
            json: { type: "boolean" },
            explain: { type: "boolean" },
            write: { type: "boolean" },
            yes: { type: "boolean" },
            "dry-run": { type: "boolean" },
            semantic: { type: "boolean" },
            conflicts: { type: "boolean" },
            "fail-on": { type: "string" },
            path: { type: "string" },
        },
    });
    const flags = {
        verify: ["init", "require", "agents", "json"],
        trace: ["agents", "json", "explain"],
        context: ["agents", "json"],
        doctor: ["agents", "write", "yes", "dry-run", "semantic", "conflicts"],
        undo: ["dry-run"],
        diff: ["agents", "json", "path", "semantic", "conflicts", "fail-on"],
    };
    for (const k of Object.keys(v))
        if (!flags[cmd]?.includes(k))
            throw new Error("Unsupported option for " + cmd + ": --" + k);
    if (cmd === "verify") {
        if (p.length || (!v.init && (v.require !== undefined || v.agents !== undefined || v.init !== undefined)))
            throw new Error("Run agent-parity verify or agent-parity verify --init <file> --agents claude,codex");
        const { verifyProject, initVerification, formatVerification } = await import("./verify.js");
        if (v.init) {
            initVerification(process.cwd(), v.init, parseAgents(v.agents ?? "claude,codex"), v.require ?? "AGENTS.md");
            if (!v.json)
                process.stdout.write("Created agent-parity.tests.json. Run agent-parity verify again after edits.\n");
        }
        const report = verifyProject(process.cwd());
        process.stdout.write(v.json ? JSON.stringify(report, null, 2) + "\n" : formatVerification(report));
        return report.passed ? 0 : 1;
    }
    if (p.length > (cmd === "diff" ? 2 : 1))
        throw new Error("Too many arguments for " + cmd + ". See --help.");
    if (cmd === "trace" && !p[0])
        throw new Error("Choose a file. Example: agent-parity trace src/auth/login.ts --explain");
    const requested = path.resolve(normalizeUserPath((cmd === "diff" ? v.path : p[0]) || "."));
    let root = cmd === "trace" ? path.dirname(requested) : requested;
    if (!fs.existsSync(root) || !fs.statSync(root).isDirectory())
        throw new Error("Directory not found: " + root);
    if (cmd === "trace" || cmd === "context") {
        let probe = root;
        while (!fs.existsSync(path.join(probe, ".git")) && path.dirname(probe) !== probe)
            probe = path.dirname(probe);
        if (fs.existsSync(path.join(probe, ".git")))
            root = probe;
        else if (!path.relative(process.cwd(), root).startsWith("..") &&
            !path.isAbsolute(path.relative(process.cwd(), root)))
            root = process.cwd();
    }
    const print = (s) => {
        process.stdout.write(s);
    };
    if (cmd === "undo") {
        print(undo(root, !!v["dry-run"]));
        return 0;
    }
    const config = loadConfig(root);
    const agents = v.agents ? parseAgents(v.agents) : config.agents?.length ? config.agents : [...AGENT_IDS];
    const opts = {
        ...config,
        agents,
        conflicts: !!(v.conflicts || v.semantic || cmd === "doctor"),
        semantic: !!v.semantic,
    };
    const output = (d, format) => print(v.json ? JSON.stringify(d, null, 2) + "\n" : format(d));
    if (cmd === "trace")
        output(traceFile(root, requested, agents), (r) => formatTrace(r, !!v.explain));
    if (cmd === "context")
        output(contextReport(root, requested, agents), formatContext);
    if (cmd === "doctor")
        await doctor(root, opts, !!v.write && !v["dry-run"], !!v.yes, print);
    if (cmd === "diff") {
        if (!p[0])
            throw new Error("Example: agent-parity diff origin/main HEAD");
        const level = v["fail-on"] ?? config.failOn ?? "error";
        if (level !== "none" && level !== "warn" && level !== "error")
            throw new Error("Choose --fail-on error, warn or none.");
        const r = compareRevisions(root, p[0], p[1], opts);
        output(r, formatRegressions);
        return shouldFail(r.introduced, level) || (level === "warn" && r.agents.some((a) => a.lost.length)) ? 1 : 0;
    }
    return 0;
}
//# sourceMappingURL=tools.js.map