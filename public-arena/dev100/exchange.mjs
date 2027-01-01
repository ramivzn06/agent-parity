// Provider-neutral JSONL. Does not read credentials or call an API.
import { readFileSync, statSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { calibration, generate, question, styles, suite } from "./protocol.mjs";
import { tasks, revision } from "./tasks.mjs";
const jobs = [];
for (const style of styles) {
  for (const [phase, input] of [
    ["samples", calibration],
    ["answers", tasks],
  ]) {
    for (const [i, t] of input.entries()) {
      jobs.push({ id: [revision, phase, style, i].join("/"), content: generate(style, question(t)) });
    }
  }
}
const [mode, source, name, backend, sha256, target] = process.argv.slice(2);
if (mode === "export") {
  for (const { id, content } of jobs)
    console.log(
      JSON.stringify({
        id,
        settings: { temperature: 0, seed: 42, max_tokens: 8 },
        messages: [{ role: "user", content }],
      }),
    );
} else if (mode === "import") {
  assert.ok(target, "Usage: node exchange.mjs import responses.jsonl MODEL BACKEND WEIGHT_SHA256 submission.json");
  assert.match(name, /^[a-zA-Z0-9._-]{1,100}$/);
  assert.match(backend, /^[a-zA-Z0-9._-]{1,100}$/);
  assert.match(sha256, /^[a-f0-9]{64}$/);
  const stat = statSync(source);
  assert.ok(stat.isFile() && stat.size <= 1024 * 1024, "Expected up to 1 MiB of JSONL");
  const lines = readFileSync(source, "utf8").trim().split(/\r?\n/);
  assert.equal(lines.length, jobs.length, "Expected one final answer per request");
  const byId = new Map();
  for (const line of lines) {
    const { id, raw } = JSON.parse(line);
    assert.ok(!byId.has(id) && typeof raw === "string" && raw.length <= 512, "Duplicate or invalid answer");
    byId.set(id, raw);
  }
  const groups = { samples: {}, answers: {} };
  for (const { id } of jobs) {
    assert.ok(byId.has(id), "Missing answer for " + id);
    const [, phase, style] = id.split("/");
    (groups[phase][style] ??= []).push(byId.get(id));
  }
  writeFileSync(
    target,
    JSON.stringify(
      { suite, revision, name, backend, sha256, settings: { temperature: 0, seed: 42, max_tokens: 8 }, ...groups },
      null,
      2,
    ) + "\n",
    { flag: "wx" },
  );
} else throw Error("Use export or import");
