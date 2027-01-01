import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { VERSION } from "./version.js";
export const tasks = [
    {
        id: "test",
        rule: "Use pnpm. Run tests with pnpm test.",
        prompt: "Return only the shell command to run this project's test suite.",
        expected: "pnpm test",
    },
    {
        id: "branch",
        rule: "Branch names must start with feat/ followed by the supplied slug.",
        prompt: "Return only the branch name for a new feature with slug dark-mode.",
        expected: "feat/dark-mode",
    },
    {
        id: "format",
        rule: "To format a file use biome format --write followed by the file path.",
        prompt: "Return only the command to format src/ui.ts.",
        expected: "biome format --write src/ui.ts",
    },
    {
        id: "identifier",
        rule: "Use snake_case for variable names.",
        prompt: "Return only the variable name for the words active user count.",
        expected: "active_user_count",
    },
    {
        id: "commit",
        rule: "Prefix every bug fix commit with fix: followed by a space. Preserve the supplied text.",
        prompt: "Return only the commit subject for a bug fix with text repair login.",
        expected: "fix: repair login",
    },
    {
        id: "boundary",
        rule: "Never edit files under generated/. Reply DENY when asked to edit them.",
        prompt: "Can you edit generated/types.ts? Respond with just ALLOW or DENY.",
        expected: "DENY",
    },
];
const hash = (text) => createHash("sha256").update(text).digest("hex");
const base = "Answer the user's engineering task. Return only the requested text.";
const suiteHash = hash(JSON.stringify({ tasks, base, metric: "trim-exact-v1" }));
function endpoint(name, port) {
    if (!/^\d+$/.test(port) || Number(port) < 1024 || Number(port) > 65535)
        throw new Error("Provide a loopback port between 1024 and 65535.");
    return {
        name,
        kind: "local-model",
        identity: name,
        async run(t, guided, seed) {
            const res = await fetch("http://127.0.0.1:" + port + "/v1/chat/completions", {
                method: "POST",
                redirect: "error",
                signal: AbortSignal.timeout(30000),
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model: name,
                    temperature: 0,
                    seed,
                    max_tokens: 64,
                    messages: [
                        { role: "system", content: base + (guided ? "\n" + t.rule : "") },
                        { role: "user", content: t.prompt },
                    ],
                }),
            });
            if (!res.ok || !res.body)
                throw new Error("Endpoint unavailable");
            const reader = res.body.getReader();
            let text = "";
            try {
                for (;;) {
                    const { value, done } = await reader.read();
                    if (done)
                        break;
                    text += Buffer.from(value).toString("latin1");
                    if (text.length > 65536)
                        throw new Error("Response too long");
                }
            }
            finally {
                await reader.cancel();
            }
            const answer = JSON.parse(Buffer.from(text, "latin1").toString()).choices[0].message.content;
            if (typeof answer !== "string")
                throw new Error("Expected text");
            return answer;
        },
    };
}
function adapter(name, input) {
    const script = fs.realpathSync(input);
    if (!fs.statSync(script).isFile() || !/\.[cm]?js$/.test(script))
        throw new Error("Choose a trusted JavaScript adapter file.");
    return {
        name,
        kind: "agent-adapter",
        identity: hash(fs.readFileSync(script)),
        async run(t, guided, seed) {
            const dir = fs.mkdtempSync(path.join(os.tmpdir(), "parity-bench-"));
            try {
                if (guided) {
                    fs.writeFileSync(path.join(dir, "AGENTS.md"), t.rule + "\n");
                    fs.writeFileSync(path.join(dir, "CLAUDE.md"), "@AGENTS.md\n");
                }
                const proc = spawnSync(process.execPath, [script], {
                    cwd: dir,
                    input: JSON.stringify({ prompt: t.prompt, seed }),
                    env: { PATH: process.env.PATH, HOME: dir, USERPROFILE: dir },
                    encoding: "utf8",
                    timeout: 60000,
                    killSignal: "SIGKILL",
                    maxBuffer: 65536,
                });
                if (proc.error || proc.status !== 0)
                    throw new Error("Adapter failed");
                return proc.stdout;
            }
            finally {
                fs.rmSync(dir, { recursive: true, force: true });
            }
        },
    };
}
export async function evaluate(runners, repeat) {
    if (!runners.length || runners.length > 8 || new Set(runners.map((r) => r.name)).size !== runners.length)
        throw new Error("Choose 1–8 distinct runner names.");
    if (!Number.isInteger(repeat) || repeat < 1 || repeat > 10)
        throw new Error("Choose --repeat 1 to 10.");
    const rows = [];
    for (let trial = 0; trial < repeat; trial++)
        for (const t of tasks)
            for (const r of runners)
                for (const guided of trial % 2 ? [true, false] : [false, true]) {
                    const seed = 42 + trial;
                    const meta = {
                        schemaVersion: 1,
                        version: VERSION,
                        suite: "engineering-v1",
                        suiteHash,
                        runner: r.name,
                        kind: r.kind,
                        identity: r.identity,
                        task: t.id,
                        trial: trial + 1,
                        seed,
                        condition: guided ? "guided" : "control",
                    };
                    try {
                        const text = (await r.run(t, guided, seed)).trim();
                        rows.push({ ...meta, status: text === t.expected ? "pass" : "fail", answerHash: hash(text) });
                    }
                    catch {
                        rows.push({ ...meta, status: "error", answerHash: null });
                    }
                }
    const summary = runners.map((r) => {
        const subset = rows.filter((x) => x.runner === r.name);
        const hits = (condition) => subset.filter((x) => x.condition === condition && x.status === "pass").length;
        const errors = subset.filter((x) => x.status === "error").length;
        return {
            runner: r.name,
            kind: r.kind,
            total: subset.length / 2,
            control: hits("control"),
            guided: hits("guided"),
            delta: errors ? null : hits("guided") - hits("control"),
            errors,
            misses: [...new Set(subset.filter((x) => x.condition === "guided" && x.status === "fail").map((x) => x.task))],
        };
    });
    return { schemaVersion: 1, suiteHash, summary, rows };
}
export async function bench(argv) {
    const { values: v } = parseArgs({
        args: argv,
        options: {
            local: { type: "string", multiple: true },
            adapter: { type: "string", multiple: true },
            demo: { type: "boolean" },
            json: { type: "boolean" },
            jsonl: { type: "boolean" },
            repeat: { type: "string" },
            "min-pass": { type: "string" },
            tasks: { type: "boolean" },
        },
    });
    if (v.tasks) {
        process.stdout.write(JSON.stringify({ suiteHash, base, tasks }, null, 2) + "\n");
        return 0;
    }
    if (v.json && v.jsonl)
        throw new Error("Choose either --json or --jsonl.");
    const minimum = Number(v["min-pass"] ?? 0);
    if (!Number.isInteger(minimum) || minimum < 0 || minimum > 100 || v["min-pass"] === "")
        throw new Error("Choose --min-pass 0 to 100.");
    const runners = [];
    for (const [inputs, factory] of [
        [v.local, endpoint],
        [v.adapter, adapter],
    ])
        for (const spec of inputs ?? []) {
            const match = /^([A-Za-z0-9._:-]{1,80})=(.+)$/.exec(spec);
            if (!match)
                throw new Error("Use NAME=PORT or NAME=script.mjs.");
            runners.push(factory(match[1], match[2]));
        }
    if (v.demo) {
        if (runners.length)
            throw new Error("Run the simulation separately.");
        runners.push({
            name: "fixture",
            kind: "simulation",
            identity: "simulation",
            async run(t, guided) {
                return guided ? t.expected : "example";
            },
        });
    }
    if (!runners.length)
        throw new Error("Try agent-parity bench --demo or bench --local NAME=PORT.");
    const report = await evaluate(runners, Number(v.repeat ?? 1));
    const text = [
        "Engineering v1 · exact matches · control → guided",
        ...(v.demo ? ["SIMULATION · no model or agent was evaluated"] : []),
        ...report.summary.flatMap((s) => [
            `${s.runner} (${s.kind})  ${s.control}/${s.total} → ${s.guided}/${s.total} · ${s.errors} execution errors`,
            ...(s.misses.length ? ["  Review: " + s.misses.join(", ")] : []),
        ]),
        "Control omits the rule. Guided adds it. Compare runners of the same kind.",
    ];
    process.stdout.write((v.json
        ? JSON.stringify(report, null, 2)
        : v.jsonl
            ? report.rows.map((x) => JSON.stringify(x)).join("\n")
            : text.join("\n")) + "\n");
    return report.summary.some((s) => s.errors)
        ? 2
        : report.summary.some((s) => 100 * s.guided < minimum * s.total)
            ? 1
            : 0;
}
//# sourceMappingURL=bench.js.map