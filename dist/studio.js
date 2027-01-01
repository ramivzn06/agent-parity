import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { studioHtml } from "./studio-ui.js";
import { analyze } from "./report.js";
import { PROFILES } from "./profiles.js";
import { storage, events, history, corpus, experiment, tune, record } from "./lab.js";
export async function startStudio(root, port = 0, local, dir = storage(root)) {
    if (!Number.isInteger(port) || port < 0 || port > 65535)
        throw Error("Choose a valid local port.");
    const prefix = "/" + randomBytes(24).toString("hex") + "/";
    let busy = false, origin = "", last = 0;
    const scan = () => {
        const { report } = analyze(root, { conflicts: true });
        return {
            project: path.basename(root),
            score: report.score,
            findings: report.findings.map(({ id, file, severity, message, agents_affected, line, detail, fix }) => ({
                id,
                file,
                severity,
                message,
                line,
                detail,
                agents: agents_affected.map((id) => PROFILES[id].label),
                preview: !!fix && fix.kind !== "manual",
            })),
            agents: Object.entries(report.agents).map(([id, a]) => ({
                name: PROFILES[id].label,
                instructions: a.instructions,
                skills: a.skills,
                mcp: a.mcp,
            })),
        };
    };
    let snapshot = scan();
    const server = http.createServer(async (req, res) => {
        const nonce = randomBytes(16).toString("base64");
        res.setHeader("Content-Security-Policy", `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Referrer-Policy", "no-referrer");
        res.setHeader("X-Content-Type-Options", "nosniff");
        function send(status, data, type = "application/json") {
            res.writeHead(status, { "Content-Type": type + "; charset=utf-8" });
            res.end(typeof data === "string" ? data : JSON.stringify(data));
        }
        try {
            if ("http://" + req.headers.host !== origin ||
                !req.url?.startsWith(prefix) ||
                (req.headers.origin && req.headers.origin !== origin))
                return send(403, { error: "Use the URL printed in your terminal." });
            const key = req.url.slice(prefix.length);
            if (req.method === "GET") {
                if (!key)
                    return send(200, studioHtml(nonce), "text/html");
                if (key === "state") {
                    if (Date.now() - last > 10000) {
                        snapshot = scan();
                        last = Date.now();
                    }
                    const f = path.join(dir, "optimization.json");
                    return send(200, {
                        ...snapshot,
                        runs: history(dir),
                        events: events(dir),
                        busy,
                        optimization: fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null,
                    });
                }
                if (key === "export") {
                    res.setHeader("Content-Disposition", 'attachment; filename="agent-parity.jsonl"');
                    return send(200, corpus(history(dir)), "application/x-ndjson");
                }
            }
            if (req.method === "POST" && (key === "run" || key === "optimize")) {
                if (req.headers.origin !== origin || req.headers["content-type"]?.split(";")[0] !== "application/json")
                    return send(403, { error: "Same-origin JSON required." });
                let body = "";
                for await (const chunk of req) {
                    body += chunk;
                    if (body.length > 1024)
                        return send(413, { error: "Body too large" });
                }
                const input = JSON.parse(body);
                if (!input ||
                    typeof input !== "object" ||
                    Array.isArray(input) ||
                    Object.keys(input).some((k) => key !== "run" || k !== "repetitions"))
                    return send(400, { error: "Invalid options" });
                const n = input.repetitions ?? 1;
                if (!Number.isInteger(n) || n < 1 || n > 5)
                    return send(400, { error: "Choose 1 to 5 repetitions." });
                if (busy)
                    return send(409, { error: "An experiment is already running." });
                busy = true;
                send(202, { started: true });
                setImmediate(async () => {
                    try {
                        if (key === "run")
                            await experiment(dir, n);
                        else
                            await tune(root, dir, local);
                    }
                    catch {
                        try {
                            record(dir)("Experiment failed. Check project rules or local endpoint.");
                        }
                        catch {
                            process.stderr.write("Unable to write Studio history.\n");
                        }
                    }
                    finally {
                        busy = false;
                    }
                });
                return;
            }
            send(404, { error: "Unknown route" });
        }
        catch {
            send(400, { error: "Could not read the request or project data." });
        }
    });
    server.listen(port, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string")
        throw Error("Local server unavailable");
    origin = "http://127.0.0.1:" + address.port;
    const url = origin + prefix;
    return { server, url };
}
//# sourceMappingURL=studio.js.map