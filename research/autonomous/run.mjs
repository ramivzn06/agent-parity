import fs from "node:fs";
import { play } from "./arena.mjs";
const [index, port, out, mode = "A"] = process.argv.slice(2);
if (!/^[012]$/.test(index) || !/^\d{4,5}$/.test(port) || !out) throw Error("node run.mjs MODEL_INDEX PORT OUTPUT.json");
const model = JSON.parse(fs.readFileSync(new URL("./models.json", import.meta.url)))[index];
const settings = { model: "Qwen", temperature: 0.75, seed: 42, max_tokens: 128 };
const usage = [];
const start = performance.now();
const report = await play(async (messages, grammar) => {
  const res = await fetch("http://127.0.0.1:" + port + "/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({ ...settings, messages, grammar }),
  });
  if (!res.ok) throw Error(String(res.status));
  const data = await res.json();
  usage.push(data.usage.total_tokens);
  const action = data.choices[0].message.content.trim();
  console.log(action);
  return action;
}, mode);
fs.writeFileSync(
  out,
  JSON.stringify({ mode, model, settings, usage, durationMs: Math.round(performance.now() - start), report }, null, 2) +
    "\n",
  { flag: "wx" },
);
console.log(report.status);
