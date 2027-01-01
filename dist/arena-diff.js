import fs from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { arenaSuite, suite } from "./browser-arena.js";
import { parseStandard, violations } from "./standard.js";
export function readRun(file) {
    const stat = fs.statSync(file);
    if (!stat.isFile() || stat.size > 16 * 1024 * 1024)
        throw Error("Expected an Arena JSON file up to 16 MiB.");
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    }
    catch {
        throw Error("Cannot read Arena JSON. Save each run with arena --json.");
    }
}
function collect(input) {
    const run = input;
    if (run?.schemaVersion !== 1 ||
        run.suite !== arenaSuite ||
        !Array.isArray(run.rows) ||
        !run.rows.length ||
        run.rows.length > 8 * 10 * suite.length)
        throw Error("Expected a complete arithmetic-v1 run from arena --json.");
    const n = run.repetitions;
    const standard = run.standard === null ? null : parseStandard(JSON.stringify(run.standard));
    if (!Number.isInteger(n) || n < 1 || n > 10 || (standard && standard.evaluation.repetitions !== n))
        throw Error("Invalid repetition count.");
    standard?.policies.sort();
    const groups = new Map(), agents = new Set();
    for (const r of run.rows) {
        if (typeof r?.agent !== "string" ||
            !/^[\w.-]{1,60}$/.test(r.agent) ||
            !suite.some((t) => t.id === r.task) ||
            !Number.isInteger(r.trial) ||
            r.trial < 1 ||
            r.trial > n ||
            typeof r.instruction !== "string" ||
            !r.instruction.trim() ||
            typeof r.passed !== "boolean" ||
            !Number.isSafeInteger(r.tests) ||
            r.tests < 1 ||
            !Number.isSafeInteger(r.failed) ||
            r.failed < 0 ||
            r.failed > r.tests ||
            (r.passed && r.failed !== 0) ||
            typeof r.apiPreserved !== "boolean" ||
            typeof r.followed !== "boolean" ||
            ![null, true, false].includes(r.testsBeforeCompletion) ||
            !Number.isSafeInteger(r.unrelated) ||
            r.unrelated < 0)
            throw Error("Invalid Arena trial.");
        agents.add(r.agent);
        const key = r.agent + "/" + r.task;
        const group = groups.get(key) ?? { agent: r.agent, task: r.task, passed: 0, trials: new Map() };
        if (group.trials.has(r.trial))
            throw Error("Duplicate trial for " + key);
        group.trials.set(r.trial, { instruction: r.instruction, tests: r.tests });
        if (r.passed && (!standard || !violations(r, standard).length))
            group.passed++;
        groups.set(key, group);
    }
    if (agents.size > 8 || run.rows.length !== agents.size * suite.length * n)
        throw Error("Incomplete Arena run. Include every task and trial.");
    return { groups, standard, n };
}
export function compareRuns(base, candidate) {
    const a = collect(base), b = collect(candidate);
    if (a.n !== b.n || !isDeepStrictEqual(a.standard, b.standard))
        throw Error("Use the same standard and repetition count.");
    if (a.groups.size !== b.groups.size)
        throw Error("Agent sets differ.");
    const changes = [];
    let regressions = 0, improvements = 0;
    for (const key of [...a.groups.keys()].sort()) {
        const before = a.groups.get(key), after = b.groups.get(key);
        if (!after)
            throw Error("Agent sets differ.");
        if (!isDeepStrictEqual(before.trials, after.trials))
            throw Error("Instructions or test counts differ for " + key);
        const delta = after.passed - before.passed;
        if (!delta)
            continue;
        if (delta < 0)
            regressions++;
        else
            improvements++;
        changes.push({ agent: before.agent, task: before.task, before: before.passed, after: after.passed, delta });
    }
    return {
        schemaVersion: 1,
        suite: arenaSuite,
        repetitions: a.n,
        regressions,
        improvements,
        unchanged: a.groups.size - changes.length,
        changes,
    };
}
export function formatDiff(d) {
    const count = (n, name) => n + " " + name + (n === 1 ? "" : "s");
    return [
        "Arena · " + d.suite + " · compliant passes per task · " + count(d.repetitions, "trial"),
        ...d.changes.map((c) => (c.delta < 0 ? "DROP" : "GAIN") + "  " + c.agent + " / " + c.task + "  " + c.before + " → " + c.after),
        count(d.regressions, "regression") +
            " · " +
            count(d.improvements, "improvement") +
            " · " +
            d.unchanged +
            " unchanged",
    ].join("\n");
}
//# sourceMappingURL=arena-diff.js.map