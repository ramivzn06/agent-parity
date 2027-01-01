import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const run = promisify(execFile);
const fixture = [
    ["AGENTS.md", true],
    ["src/AGENTS.override.md", true],
    ["src/AGENTS.md", false],
    ["sibling/AGENTS.md", false],
];
// Only count marker text in user/developer/system messages or the instructions field.
export function matchProbe(body, markers) {
    if (!body || typeof body !== "object" || !("input" in body) || !Array.isArray(body.input))
        return null;
    const text = [];
    if ("instructions" in body && typeof body.instructions === "string")
        text.push(body.instructions);
    for (const msg of body.input) {
        if (!msg || !["user", "system", "developer"].includes(msg.role))
            continue;
        if (typeof msg.content === "string")
            text.push(msg.content);
        if (Array.isArray(msg.content))
            for (const item of msg.content)
                if (item?.type === "input_text" && typeof item.text === "string")
                    text.push(item.text);
    }
    if (!text.some((t) => t.includes("Reply OK.")))
        return null;
    return markers.map((marker) => text.some((t) => t.includes(marker)));
}
export async function probeCodex() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-parity-probe-"));
    const root = path.join(dir, "project"), home = path.join(dir, "home"), config = path.join(home, ".codex");
    const markers = fixture.map(() => randomUUID());
    const route = "/" + randomUUID() + "/v1";
    let seen = null;
    const server = createServer((req, res) => {
        if (req.method !== "POST" || req.url !== route + "/responses") {
            res.writeHead(404).end();
            return;
        }
        let raw = "";
        req.setEncoding("utf8");
        req.on("data", (chunk) => {
            if (raw.length + chunk.length > 2_000_000) {
                req.destroy();
                return;
            }
            raw += chunk;
        });
        req.on("end", () => {
            try {
                seen ??= matchProbe(JSON.parse(raw), markers);
            }
            catch {
                /* no raw diagnostics */
            }
            raw = "";
            // Stop before inference. A 400 is terminal and does not request retries.
            res
                .writeHead(400, { "Content-Type": "application/json", Connection: "close" })
                .end('{"error":{"message":"Probe complete","type":"invalid_request_error"}}');
        });
    });
    try {
        fs.mkdirSync(config, { recursive: true });
        fs.mkdirSync(path.join(root, ".git"), { recursive: true });
        fixture.forEach(([source], i) => {
            const abs = path.join(root, source);
            fs.mkdirSync(path.dirname(abs), { recursive: true });
            fs.writeFileSync(abs, "Instruction marker " + markers[i] + "\n");
        });
        const cwd = path.join(root, "src");
        server.listen(0, "127.0.0.1");
        await once(server, "listening");
        const address = server.address();
        if (!address || typeof address === "string")
            throw new Error("Cannot bind loopback.");
        const endpoint = "http://127.0.0.1:" + address.port + route;
        fs.writeFileSync(path.join(config, "config.toml"), `model_provider="parity"
model="gpt-5"
check_for_update_on_startup=false
[analytics]
enabled=false
[feedback]
enabled=false
[model_providers.parity]
name="Parity local fixture"
base_url="${endpoint}"
wire_api="responses"
requires_openai_auth=false
request_max_retries=0
stream_max_retries=0
`);
        const env = {
            PATH: (process.env.PATH ?? "")
                .split(path.delimiter)
                .filter((x) => path.isAbsolute(x))
                .join(path.delimiter),
            HOME: home,
            USERPROFILE: home,
            CODEX_HOME: config,
            TMPDIR: dir,
            TEMP: dir,
            TMP: dir,
            OPENAI_BASE_URL: endpoint,
            HTTP_PROXY: "http://127.0.0.1:1",
            HTTPS_PROXY: "http://127.0.0.1:1",
            NO_PROXY: "127.0.0.1",
            ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
        };
        const options = { cwd, env, timeout: 15000, maxBuffer: 128 * 1024, killSignal: "SIGKILL" };
        const version = (await run("codex", ["--version"], options)).stdout.match(/\d+\.\d+\.\d+[\w.-]*/)?.[0] ?? "unknown";
        try {
            const child = run("codex", ["exec", "--ephemeral", "--skip-git-repo-check", "--sandbox", "read-only", "Reply OK."], options);
            child.child.stdin?.end();
            await child;
        }
        catch {
            /* Expected local 400. Only the captured request counts. */
        }
        if (!seen)
            throw new Error("No matching local Responses request.");
        const results = fixture.map(([source, expected], i) => ({ source, expected, observed: seen[i] }));
        return {
            schemaVersion: 1,
            agent: "codex",
            version,
            evidence: "responses-request",
            fixture: "nested-override-v1",
            passed: results.every((r) => r.expected === r.observed),
            results,
        };
    }
    finally {
        server.close();
        server.closeAllConnections();
        fs.rmSync(dir, { recursive: true, force: true });
    }
}
export async function probe(argv) {
    if (argv[0] !== "codex" || argv.length > 2 || (argv.length === 2 && argv[1] !== "--json")) {
        process.stderr.write("Usage: agent-parity probe codex [--json]\n");
        return 2;
    }
    try {
        const report = await probeCodex();
        process.stdout.write(argv.includes("--json")
            ? JSON.stringify(report, null, 2) + "\n"
            : [
                "Codex " + report.version + " · instructions in a local Responses request",
                ...report.results.map((r) => (r.expected === r.observed ? "PASS" : "FAIL") +
                    "  " +
                    r.source +
                    " · " +
                    (r.observed ? "present" : "absent")),
                "Synthetic project. Stopped before inference. No model behavior measured.",
            ].join("\n") + "\n");
        return report.passed ? 0 : 1;
    }
    catch {
        process.stderr.write("No probe result. Check that Codex CLI is installed, supports custom Responses providers and ephemeral sessions, and loopback is available.\n");
        return 2;
    }
}
//# sourceMappingURL=probe.js.map