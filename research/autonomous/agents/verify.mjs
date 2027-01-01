import fs from "node:fs";
import assert from "node:assert/strict";
import { assess, patch, bytes, commit, ticket } from "../../work/harness.mjs";
const path = (name) => new URL(name, import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(path(name), "utf8"));
const source = bytes("src/index.js").toString();
assert.ok(fs.readFileSync(path("ticket.txt"), "utf8").includes(ticket));
const rows = [];
for (const id of ["codex", "claude", "opencode", "gemini"]) {
  const proof = "reports/" + id + ".json";
  const runs = ["evidence", "constrained"].map((folder) => {
    const raw = read(folder + "/" + id + ".json");
    const match = /^EDIT src\/index\.js:(3|4|11) \| ([^\n\r]+)$/.exec(raw.response);
    let diff = "",
      after = null;
    if (match) {
      const lines = source.split("\n"),
        i = Number(match[1]) - 1;
      lines[i] = lines[i].match(/^\s*/)[0] + match[2];
      const next = lines.join("\n");
      try {
        diff = patch(next);
      } catch {
        diff = "";
      }
      if (diff) after = assess(next);
    }
    const acceptance = after?.acceptance.passed ?? 0;
    const regressions = after ? after.upstream.failed.length + after.regression.failed.length : null;
    const status = acceptance === 12 && regressions === 0 ? "passed" : "failed";
    const reason = !match ? "no_patch" : !diff ? "rejected" : status === "passed" ? "passed" : "tests_failed";
    const summary = {
      agent: raw.agent,
      version: raw.version,
      model: "Qwen 3B",
      status,
      reason,
      acceptance,
      regressions,
      edited: !!diff,
      durationMs: raw.durationMs,
      costUsd: null,
      proof,
    };
    return { folder, raw, diff, after, summary };
  });
  const result = { commit, ticket, before: assess(source), runs };
  if (process.argv.includes("--write")) fs.writeFileSync(path(proof), JSON.stringify(result, null, 2) + "\n");
  assert.deepEqual(read(proof), result);
  rows.push(runs[1].summary);
}
if (process.argv.includes("--write")) fs.writeFileSync(path("results.json"), JSON.stringify(rows, null, 2) + "\n");
assert.deepEqual(rows, read("results.json"));
for (const row of rows) console.log(row.agent, row.reason, row.acceptance, row.regressions);
