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
    return { groups, standard, n, rows: run.rows, agents };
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
// A missing cost or unknown test signal is not proof of zero cost or skipped tests.
export function reliability(input) {
    const { rows, agents, n, standard } = collect(input);
    const results = [...agents].sort().map((agent) => {
        const trials = rows.filter((row) => row.agent === agent);
        const count = (predicate) => trials.filter(predicate).length;
        let costUsd = 0;
        let unrelated = 0;
        for (const row of trials) {
            if (row.costUsd == null)
                costUsd = null;
            else {
                if (!Number.isFinite(row.costUsd) || row.costUsd < 0 || row.costUsd > 2e9)
                    throw Error("Invalid trial cost.");
                if (costUsd !== null)
                    costUsd += row.costUsd;
            }
            unrelated += row.unrelated;
            if (!Number.isSafeInteger(unrelated))
                throw Error("Invalid unrelated edit count.");
        }
        return {
            agent,
            total: trials.length,
            passed: count((r) => r.passed),
            followed: count((r) => r.followed),
            apiPreserved: count((r) => r.apiPreserved),
            unrelated,
            trialsWithUnrelatedEdits: count((r) => r.unrelated > 0),
            testsBeforeCompletion: {
                yes: count((r) => r.testsBeforeCompletion === true),
                no: count((r) => r.testsBeforeCompletion === false),
                unknown: count((r) => r.testsBeforeCompletion === null),
            },
            costUsd,
            reliable: count((r) => r.passed &&
                r.followed &&
                r.apiPreserved &&
                r.unrelated === 0 &&
                (!standard || violations(r, standard).length === 0)),
        };
    });
    return { schemaVersion: 1, suite: arenaSuite, repetitions: n, standard, agents: results };
}
export function formatReliability(report) {
    return [
        "Arena reliability · " +
            report.suite +
            " · " +
            (report.standard ? "standard v1 applied" : "no additional policies"),
        ...report.agents.flatMap((agent) => {
            const ratio = (value) => value + "/" + agent.total;
            const tests = agent.testsBeforeCompletion;
            return [
                agent.agent + " · reliable " + ratio(agent.reliable),
                "  Passed " +
                    ratio(agent.passed) +
                    " · instructions followed " +
                    ratio(agent.followed) +
                    " · API preserved " +
                    ratio(agent.apiPreserved),
                "  Unrelated edits " +
                    agent.unrelated +
                    " across " +
                    ratio(agent.trialsWithUnrelatedEdits) +
                    " trials · cost " +
                    (agent.costUsd === null ? "unknown" : "USD " + agent.costUsd),
                "  Tests before completion · yes " +
                    ratio(tests.yes) +
                    " · no " +
                    ratio(tests.no) +
                    " · unknown " +
                    ratio(tests.unknown),
            ];
        }),
    ].join("\n");
}
//# sourceMappingURL=arena-diff.js.map