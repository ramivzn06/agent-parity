import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { checkRepetitions, references, suite, trialSteps, } from "./browser-arena.js";
export { arenaSuite } from "./browser-arena.js";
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
    const steps = trialSteps(task, runner, trial, event);
    let step = steps.next();
    while (!step.done) {
        const { files, input, solve } = step.value;
        let patch, unrelated;
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "parity-arena-"));
        try {
            for (const [filename, content] of Object.entries(files))
                fs.writeFileSync(path.join(root, filename), content);
            patch = runner.file
                ? await invoke(runner.file, root, input())
                : solve(fs.readFileSync(path.join(root, "AGENTS.md"), "utf8"));
            unrelated = changes(root, files);
        }
        finally {
            fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
        }
        step = steps.next({ patch, unrelated });
    }
    return step.value;
}
export async function runArena(options) {
    checkRepetitions(options.repetitions);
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
        : references.map((name) => ({ name }));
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