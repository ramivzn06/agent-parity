import { rankRows } from "./browser-arena.js";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHash, randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { arenaSuite, runArena } from "./arena.js";
import { example, parseStandard, violations } from "./standard.js";
import { optimize } from "./optimize.js";
import { VERSION } from "./version.js";
import { analyze } from "./report.js";
import { probeClaude } from "./observe.js";
import { probeCodex } from "./probe.js";
export const suite = arenaSuite;
export const digest = (data) => createHash("sha256").update(data).digest("hex");
export function storage(root) {
    return path.join(os.homedir(), ".agent-parity", "lab", digest(fs.realpathSync(root)));
}
const stamp = () => new Date().toISOString();
export function record(dir, session = randomUUID()) {
    return (message) => {
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
        const item = { time: stamp(), message, session };
        fs.appendFileSync(path.join(dir, "events.jsonl"), JSON.stringify(item) + "\n", { mode: 0o600 });
        return item;
    };
}
export function events(dir) {
    const file = path.join(dir, "events.jsonl");
    if (!fs.existsSync(file))
        return [];
    const fd = fs.openSync(file, "r");
    try {
        const size = fs.fstatSync(fd).size, b = Buffer.alloc(Math.min(size, 262144));
        fs.readSync(fd, b, 0, b.length, size - b.length);
        return b
            .toString()
            .split("\n")
            .slice(size > b.length ? 1 : 0, -1)
            .slice(-500)
            .map((s) => JSON.parse(s));
    }
    finally {
        fs.closeSync(fd);
    }
}
export function ranking(rows, spec) {
    return rankRows(rows, (r) => !spec || !violations(r, spec).length);
}
export async function experiment(dir, repetitions, adapters, spec) {
    if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 10)
        throw Error("Choose 1 to 10 repetitions.");
    const id = randomUUID(), time = stamp(), emit = record(dir, id);
    if (adapters?.some((a) => !/^([\w.-]{1,60})=(.+\.[cm]?js)$/.test(a)))
        throw Error("Use NAME=trusted-script.mjs");
    const fingerprints = adapters?.map((s) => ({ name: s.split("=")[0], sha256: digest(fs.readFileSync(s.slice(s.indexOf("=") + 1))) })) ??
        [];
    emit("Arena started · " + repetitions + " repetitions");
    try {
        const rows = await runArena({
            repetitions,
            ...(adapters?.length ? { adapters } : {}),
            onEvent: emit,
            onRow: (r) => {
                emit(r.agent +
                    " · " +
                    r.task +
                    " · " +
                    (r.firstPass ? "first pass" : r.passed ? "recovered" : "failed") +
                    " · " +
                    (r.tests - r.failed) +
                    "/" +
                    r.tests +
                    " tests" +
                    (r.unrelated ? " · unrelated edits " + r.unrelated : ""));
            },
        });
        if (!rows.length)
            throw Error("No measurements.");
        const board = ranking(rows, spec);
        const run = {
            schemaVersion: 1,
            version: VERSION,
            suite,
            id,
            time,
            repetitions,
            fingerprints,
            standard: spec ?? null,
            ranking: board,
            rows: rows.map((r) => ({ ...r, violations: spec ? violations(r, spec) : [] })),
        };
        const file = path.join(dir, time.replaceAll(":", "-") + "-" + id + ".run.json");
        fs.writeFileSync(file + ".tmp", JSON.stringify(run), { mode: 0o600, flag: "wx" });
        fs.renameSync(file + ".tmp", file);
        emit("Arena completed · " + rows.length + " outcomes");
        return run;
    }
    catch (e) {
        emit("Arena stopped · no complete result");
        throw e;
    }
}
export function history(dir) {
    if (!fs.existsSync(dir))
        return [];
    return fs
        .readdirSync(dir)
        .filter((x) => x.endsWith(".run.json"))
        .sort()
        .reverse()
        .slice(0, 30)
        .map((file) => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")));
}
export function corpus(runs) {
    return (runs
        .flatMap(({ schemaVersion, version, suite, id, time, standard, rows, fingerprints }) => rows.map((r) => JSON.stringify({ schemaVersion, version, suite, run: id, time, standard, fingerprints, ...r })))
        .join("\n") + (runs.length ? "\n" : ""));
}
export async function tune(root, dir, local) {
    const log = record(dir);
    log("Instruction review started");
    try {
        const result = await optimize(root, local);
        const tmp = path.join(dir, randomUUID() + ".tmp");
        fs.writeFileSync(tmp, JSON.stringify(result), { flag: "wx", mode: 0o600 });
        fs.renameSync(tmp, path.join(dir, "optimization.json"));
        log("Review complete · " + (result.recommendation ?? "no validated winner"));
        return result;
    }
    catch (e) {
        log("Review unavailable");
        throw e;
    }
}
export async function lab(argv) {
    const cmd = argv[0], root = process.cwd(), dir = storage(root);
    const { values: v, positionals } = parseArgs({
        args: argv.slice(1),
        allowPositionals: true,
        options: {
            json: { type: "boolean" },
            example: { type: "boolean" },
            standard: { type: "string" },
            repeat: { type: "string" },
            adapter: { type: "string", multiple: true },
            local: { type: "string" },
            port: { type: "string" },
            export: { type: "boolean" },
            compare: { type: "string" },
            reliability: { type: "string", multiple: true },
        },
    });
    const flags = {
        arena: ["repeat", "adapter", "json", "standard"],
        standard: ["example"],
        session: ["json"],
        history: ["json", "export", "compare", "reliability"],
        optimize: ["local", "json"],
        studio: ["port", "local"],
    };
    if (positionals.length > (cmd === "standard" || (cmd === "history" && v.compare !== undefined) ? 1 : 0) ||
        Object.keys(v).some((k) => !flags[cmd]?.includes(k)))
        throw Error("Unsupported arguments for " + cmd + ". See --help.");
    const print = (obj, text) => process.stdout.write((v.json ? JSON.stringify(obj, null, 2) : text) + "\n");
    if (cmd === "studio") {
        const { url } = await (await import("./studio.js")).startStudio(root, Number(v.port ?? 0), v.local);
        process.stdout.write("Agent Parity Studio · local only · Ctrl+C to stop\n" + url + "\n");
        return 0;
    }
    if (cmd === "standard") {
        if (v.example) {
            process.stdout.write(example);
            return 0;
        }
        parseStandard(fs.readFileSync(positionals[0] ?? "agent-parity.yaml", "utf8"));
        print(null, "Valid Agent Parity Standard v1.");
        return 0;
    }
    if (cmd === "arena") {
        const spec = v.standard !== undefined ? parseStandard(fs.readFileSync(v.standard, "utf8")) : undefined;
        if (spec && v.repeat !== undefined)
            throw Error("Set repetitions in the standard only.");
        const run = await experiment(dir, spec?.evaluation.repetitions ?? Number(v.repeat ?? 1), v.adapter, spec);
        const threshold = spec?.evaluation["minimum-success-rate"] ?? 0;
        print(run, [
            "Arena · " + suite + " · " + (v.adapter ? "trusted adapters" : "deterministic reference agents"),
            ...run.ranking.map((r) => r.agent +
                "  " +
                r.passed +
                "/" +
                r.total +
                " passed · " +
                r.recovered +
                " recovered · " +
                r.unrelated +
                " unrelated edits · " +
                r.durationMs.toFixed(1) +
                " ms" +
                (r.rate < threshold ? " · below threshold" : "")),
            "Export synthetic evidence with agent-parity history --export",
        ].join("\n"));
        return run.ranking.some((r) => r.rate < threshold) ? 1 : 0;
    }
    if (cmd === "history") {
        if (v.reliability !== undefined) {
            if (v.export || v.compare !== undefined || v.reliability.length !== 1 || !v.reliability[0])
                throw Error("Usage: agent-parity history --reliability run.json [--json]");
            const { reliability, readRun, formatReliability } = await import("./arena-diff.js");
            const result = reliability(readRun(v.reliability[0]));
            print(result, formatReliability(result));
            return 0;
        }
        if (v.compare !== undefined) {
            if (v.export || !v.compare || !positionals[0])
                throw Error("Usage: agent-parity history --compare base.json candidate.json [--json]");
            const { compareRuns, readRun, formatDiff } = await import("./arena-diff.js");
            const result = compareRuns(readRun(v.compare), readRun(positionals[0]));
            print(result, formatDiff(result));
            return result.regressions ? 1 : 0;
        }
        if (v.export && v.json)
            throw Error("Choose either --export or --json.");
        const runs = history(dir);
        if (v.export) {
            if (!runs.length)
                throw Error("No runs. Start with agent-parity arena.");
            process.stdout.write(corpus(runs));
            return 0;
        }
        const timeline = events(dir);
        print({ runs, events: timeline }, timeline.map((e) => e.time + "  " + e.message).join("\n") ||
            "No history. Start with agent-parity session or arena.");
        return 0;
    }
    if (cmd === "session") {
        const log = record(dir), items = [];
        const add = (message) => items.push(log(message));
        add("Synthetic client probes started");
        const conflicts = analyze(root, { conflicts: true }).report.findings.filter((f) => f.id.startsWith("CON"));
        add("Separate static project scan · " + conflicts.length + " conflict warnings");
        const claude = probeClaude();
        for (const event of claude.events)
            add("Claude " + claude.version + " · " + event.path + " · " + event.loadReason);
        if (claude.status === "unavailable")
            add("Claude startup evidence unavailable");
        for (const file of claude.missing)
            add("Claude · no evidence for " + file);
        const codex = await probeCodex().catch(() => null);
        if (codex)
            for (const r of codex.results)
                add("Codex " +
                    codex.version +
                    " · " +
                    r.source +
                    " · " +
                    (r.observed ? "present" : "absent") +
                    (r.expected === r.observed ? "" : " · mismatch"));
        else
            add("Codex request unavailable");
        add("Probes finished · collection times only, no inference");
        print({ claude, codex, events: items }, items.map((e) => e.time + "  " + e.message).join("\n"));
        return !codex || claude.status === "unavailable" ? 2 : !codex.passed || claude.missing.length ? 1 : 0;
    }
    const opt = await tune(root, dir, v.local);
    print(opt, [
        "Instruction review · " + opt.mode,
        ...opt.issues,
        ...opt.variants.map((x) => x.name +
            " · " +
            (opt.totalTrain
                ? x.train + "/" + opt.totalTrain + " train · " + x.validation + "/" + opt.totalValidation + " holdout"
                : "unscored") +
            "\n" +
            x.text),
        opt.recommendation
            ? "Validated choice · " + opt.recommendation
            : "No validated winner. Project instructions unchanged.",
    ].join("\n"));
    return 0;
}
//# sourceMappingURL=lab.js.map