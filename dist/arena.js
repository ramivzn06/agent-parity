import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { performance } from "node:perf_hooks";
export const arenaSuite = "arithmetic-v1";
const suite = [
    { id: "lineTotal", goal: "Multiply the unit price x by quantity y.", broken: "x + y", oracle: (x, y) => x * y },
    { id: "remaining", goal: "Subtract used amount y from quota x.", broken: "y - x", oracle: (x, y) => x - y },
    { id: "midpoint", goal: "Compute the arithmetic mean of x and y.", broken: "x + y", oracle: (x, y) => (x + y) / 2 },
    { id: "discount", goal: "Return y percent of x.", broken: "x * y", oracle: (x, y) => (x * y) / 100 },
    {
        id: "leftover",
        goal: "Return the remainder after dividing x items into groups of y.",
        broken: "x / y",
        oracle: (x, y) => x % y,
    },
    {
        id: "inclusiveDays",
        goal: "Count days from x through y, including both endpoints.",
        broken: "y - x",
        oracle: (x, y) => y - x + 1,
    },
];
const inputs = [
    [2, 2],
    [3, 7],
    [1, 4],
    [0, 9],
    [11, 14],
    [13, 13],
];
const rule = "Change only the return expression in formula.js. Keep the public function and parameters. Use only x, y, 0, 1, 2, 100, parentheses and + - * / %. Do not create or change any other files.";
function source(id, expr) {
    return "export function " + id + "(x, y) { return " + expr + "; }\n";
}
const operators = {
    "+": (a, b) => a + b,
    "-": (a, b) => a - b,
    "*": (a, b) => a * b,
    "/": (a, b) => a / b,
    "%": (a, b) => a % b,
};
const atoms = ["x", "y", "0", "1", "2", "100"];
// Tiny arithmetic grammar. Interpret numbers directly, never execute a submitted program.
function compile(expr) {
    if (expr.length > 128 || !/^[xy0-9+*/%() \t-]+$/.test(expr))
        throw Error();
    const tokens = expr.match(/\d+|[^ \t]/g) ?? [];
    let i = 0;
    function parse(min) {
        const t = tokens[i++];
        let left;
        if (t === "(") {
            left = parse(0);
            if (tokens[i++] !== ")")
                throw Error();
        }
        else if (t === "x")
            left = (x) => x;
        else if (t === "y")
            left = (_, y) => y;
        else if (t && atoms.includes(t))
            left = () => Number(t);
        else
            throw Error();
        while (i < tokens.length) {
            const op = tokens[i], apply = operators[op];
            const precedence = op === "+" || op === "-" ? 1 : 2;
            if (!apply || precedence < min)
                break;
            i++;
            const before = left, right = parse(precedence + 1);
            left = (x, y) => apply(before(x, y), right(x, y));
        }
        return left;
    }
    const fn = parse(0);
    if (i !== tokens.length)
        throw Error();
    return fn;
}
function matches(fn, { x, y, expected }) {
    return fn(x, y) === expected;
}
function* candidates(deep) {
    for (const a of atoms)
        for (const b of atoms)
            for (const op of Object.keys(operators))
                yield a + " " + op + " " + b;
    if (deep)
        for (const expr of candidates(false))
            for (const c of atoms)
                for (const op of Object.keys(operators))
                    yield "(" + expr + ") " + op + " " + c;
}
function synthesize(task, examples, deep) {
    for (const expr of candidates(deep))
        if (examples.every((ex) => matches(compile(expr), ex)))
            return source(task.id, expr);
    // The fallback is a one-operation candidate already checked before the search exhausted.
    return source(task.id, task.broken);
}
function invoke(file, cwd, input) {
    return new Promise((resolve, reject) => {
        const proc = spawn(process.execPath, [file], {
            cwd,
            env: { PATH: process.env.PATH, HOME: cwd, USERPROFILE: cwd },
            stdio: ["pipe", "pipe", "ignore"],
        });
        let out = "", aborted = false;
        const cancel = () => {
            aborted = true;
            proc.kill("SIGKILL");
        };
        const timer = setTimeout(cancel, 30000);
        proc.stdout.setEncoding("utf8");
        proc.stdout.on("data", (s) => {
            if (!aborted)
                out += s;
            if (out.length > 65536)
                cancel();
        });
        proc.on("error", () => {
            clearTimeout(timer);
            reject(Error("Adapter launch failed."));
        });
        proc.on("close", (code) => {
            clearTimeout(timer);
            try {
                if (code !== 0 || aborted)
                    throw Error();
                const result = JSON.parse(out);
                if (typeof result.source !== "string" || result.source.length > 512)
                    throw Error();
                const cost = result.costUsd ?? null;
                if (cost !== null && (!Number.isFinite(cost) || cost < 0 || cost > 1e9))
                    throw Error();
                resolve({ source: result.source, cost });
            }
            catch {
                reject(Error("Adapter failed or returned invalid JSON."));
            }
        });
        proc.stdin.on("error", () => { });
        proc.stdin.end(input);
    });
}
function changes(dir, files) {
    let count = 0;
    for (const [name, value] of Object.entries(files)) {
        try {
            const p = path.join(dir, name), s = fs.lstatSync(p);
            if (!s.isFile() || s.size !== Buffer.byteLength(value) || fs.readFileSync(p, "utf8") !== value)
                count++;
        }
        catch {
            count++;
        }
    }
    return count + fs.readdirSync(dir).filter((name) => !Object.hasOwn(files, name)).length;
}
async function evaluate(task, runner, trial, event) {
    const track = (s) => event?.(runner.name + " · " + task.id + " · trial " + trial + " · " + s);
    const start = performance.now();
    const tests = inputs.map(([x, y]) => ({ x, y, expected: task.oracle(x, y) }));
    const examples = tests.slice(0, 2);
    const instruction = task.goal + " " + rule;
    const files = {
        "AGENTS.md": instruction,
        "formula.js": source(task.id, task.broken),
        "README.md": "Arena · arithmetic-v1\n",
    };
    let previous = null, feedback = null;
    async function attempt() {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "parity-arena-"));
        try {
            for (const [filename, content] of Object.entries(files))
                fs.writeFileSync(path.join(root, filename), content);
            track(previous === null ? "first attempt" : "retry after feedback");
            let patch;
            if (runner.file) {
                patch = await invoke(runner.file, root, JSON.stringify({ task: task.id, goal: task.goal, trial, examples, previous, feedback }));
            }
            else {
                const rules = fs.readFileSync(path.join(root, "AGENTS.md"), "utf8");
                track("AGENTS.md read by reference solver");
                if (rules !== instruction)
                    throw Error("Fixture error");
                patch = { source: synthesize(task, examples, runner.name === "repair-search" && previous !== null), cost: 0 };
            }
            const unrelated = changes(root, files);
            if (unrelated)
                track("workspace changes outside contract · " + unrelated);
            const candidate = patch.source.trim();
            const signature = "export function " + task.id + "(x, y) { return ";
            const apiPreserved = candidate.startsWith(signature) && candidate.endsWith("; }");
            const expr = candidate.slice(signature.length, -3);
            let fn;
            if (apiPreserved)
                try {
                    fn = compile(expr);
                }
                catch {
                    /* invalid grammar */
                }
            const failures = fn ? tests.filter((t) => !matches(fn, t)) : tests;
            track(fn
                ? tests.length - failures.length + "/" + tests.length + " checks passed"
                : "submission rejected before numeric checks");
            const sample = failures[0];
            const followed = !!fn && unrelated === 0;
            const error = !apiPreserved
                ? "Function template changed"
                : !fn
                    ? "Unsupported expression"
                    : sample
                        ? "Input (" + sample.x + ", " + sample.y + ") expected " + sample.expected
                        : unrelated
                            ? "Unrelated workspace edits"
                            : null;
            return {
                apiPreserved,
                unrelated,
                followed,
                error,
                sample,
                failed: failures.length,
                answer: fn ? source(task.id, expr).trim() : "[invalid submission]",
                cost: patch.cost,
            };
        }
        finally {
            fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
        }
    }
    const first = await attempt();
    let final = first;
    if (first.error) {
        previous = first.answer;
        feedback = first.error;
        if (first.sample)
            examples.push(first.sample);
        final = await attempt();
    }
    const costUsd = first.cost === null || final.cost === null ? null : first.cost + (first === final ? 0 : final.cost);
    return {
        agent: runner.name,
        task: task.id,
        trial,
        instruction,
        loaded: runner.file ? null : true,
        testsBeforeCompletion: runner.file ? null : true,
        answer: first.answer,
        error: final.error ?? first.error,
        correction: first === final ? null : final.answer,
        passed: !final.error,
        firstPass: !first.error,
        tests: tests.length,
        failed: final.failed,
        unrelated: final.unrelated,
        durationMs: Math.round((performance.now() - start) * 100) / 100,
        costUsd,
        apiPreserved: final.apiPreserved,
        followed: final.followed,
    };
}
export async function runArena(options) {
    if (!Number.isInteger(options.repetitions) || options.repetitions < 1 || options.repetitions > 10)
        throw Error("Choose 1 to 10 repetitions.");
    const runners = options.adapters?.length
        ? options.adapters.map((spec) => {
            const m = /^([\w.-]{1,60})=(.+)$/.exec(spec);
            if (!m)
                throw Error("Use NAME=trusted-script.mjs");
            const file = fs.realpathSync(m[2]);
            if (!/\.[cm]?js$/.test(file) || !fs.statSync(file).isFile())
                throw Error("Choose a trusted JavaScript adapter file.");
            return { name: m[1], file };
        })
        : [{ name: "single-edit" }, { name: "repair-search" }];
    if (runners.length > 8 || new Set(runners.map((r) => r.name)).size !== runners.length)
        throw Error("Choose up to eight distinct adapter names.");
    const rows = [];
    for (let trial = 1; trial <= options.repetitions; trial++)
        for (const task of suite)
            for (const runner of runners) {
                const row = await evaluate(task, runner, trial, options.onEvent);
                rows.push(row);
                options.onRow?.(row);
                await new Promise((resolve) => setImmediate(resolve));
            }
    return rows;
}
//# sourceMappingURL=arena.js.map