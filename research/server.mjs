import http from "node:http";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { datasetURL, score, compare } from "./sdk.mjs";
export function start(port = 0) {
  const tasks = JSON.parse(fs.readFileSync(datasetURL, "utf8"));
  const server = http.createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, {
        "content-type": "application/json; charset=utf-8",
        "x-content-type-options": "nosniff",
        "cache-control": "no-store",
      });
      res.end(JSON.stringify(body));
    };
    if (req.headers.host !== "127.0.0.1:" + server.address().port || req.headers.origin)
      return send(403, { error: "Use loopback from your CLI" });
    try {
      const u = new URL(req.url, "http://127.0.0.1");
      if (req.method === "GET" && u.pathname === "/v1/tasks") {
        const domain = u.searchParams.get("domain"),
          split = u.searchParams.get("split");
        return send(
          200,
          tasks
            .filter((t) => (!domain || domain === t.domain) && (!split || split === t.split))
            .map(({ expected, ...task }) => task),
        );
      }
      if (req.method !== "POST" || !["/v1/score", "/v1/compare"].includes(u.pathname))
        return send(404, { error: "Unknown route" });
      if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || ""))
        return send(415, { error: "Use application/json" });
      let size = 0;
      const chunks = [];
      for await (const buf of req) {
        size += buf.length;
        if (size > 1048576) return send(413, { error: "1 MiB maximum" });
        chunks.push(buf);
      }
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      return send(
        200,
        u.pathname === "/v1/compare" ? compare(tasks, body.before, body.after) : score(tasks, body.answers),
      );
    } catch {
      return send(400, { error: "Expected valid JSON and unique task IDs with string answers" });
    }
  });
  server.requestTimeout = 15000;
  return server.listen(port, "127.0.0.1");
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const server = start(Number(process.argv[2] || 0));
  server.once("listening", () => console.log("http://127.0.0.1:" + server.address().port + "/v1/tasks"));
}
