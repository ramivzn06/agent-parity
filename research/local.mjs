// Only loopback inference. Run with an explicitly trusted llama-server.
import fs from "node:fs";
import { datasetURL, score, promptFor, optimize, variants } from "./sdk.mjs";
import { createHash } from "node:crypto";
const [mode, port, name, source, target] = process.argv.slice(2);
if (
  !["benchmark", "optimize"].includes(mode) ||
  !/^\d{4,5}$/.test(port) ||
  +port < 1024 ||
  +port > 65535 ||
  !/^[\w.-]{1,80}$/.test(name) ||
  !target
)
  throw Error("node local.mjs benchmark|optimize PORT MODEL -|AGENTS.md NEW_REPORT.json");
if (fs.existsSync(target)) throw Error("Use a new report path");
const tasksBytes = fs.readFileSync(datasetURL);
const tasks = JSON.parse(tasksBytes);
const base = "http://127.0.0.1:" + port;
const settings = { model: name, temperature: 0, seed: 42, max_tokens: 8 };
const requests = async (prompt) => {
  const response = await fetch(base + "/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({ ...settings, messages: [{ role: "user", content: prompt }] }),
  });
  if (!response.ok) throw Error("Local inference failed " + response.status);
  const reply = await response.json();
  if (typeof reply.choices?.[0]?.message?.content !== "string") throw Error("Missing final response");
  return reply.choices[0].message.content;
};
const report = { suite: "dev1000-v1", mode, settings, sha256: createHash("sha256").update(tasksBytes).digest("hex") };
if (mode === "benchmark") {
  if (source !== "-") throw Error("Benchmark does not use a private file. Pass -");
  const answers = [];
  for (let i = 0; i < tasks.length; i += 8) {
    answers.push(
      ...(await Promise.all(
        tasks.slice(i, i + 8).map(async (task) => ({ id: task.id, raw: await requests(promptFor(task)) })),
      )),
    );
  }
  const { rows, ...summary } = score(tasks, answers);
  Object.assign(report, { answers, summary });
  console.log(summary);
} else {
  const st = fs.lstatSync(source);
  if (!st.isFile() || st.size > 4096) throw Error("Use a regular instructions file up to 4096 bytes");
  const text = fs.readFileSync(source, "utf8");
  variants(text);
  const result = await optimize(tasks, text, requests);
  report.result = result;
  console.log(result.delta, "Keep:", result.recommendation);
}
fs.writeFileSync(target, JSON.stringify(report, null, 2) + "\n", { mode: 0o600, flag: "wx" });
