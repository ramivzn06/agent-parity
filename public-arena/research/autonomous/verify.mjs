import fs from "node:fs";
import assert from "node:assert/strict";
import { play } from "./arena.mjs";
const read = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url)));
const rows = [];
for (const prefix of ["", "b"])
  for (let i = 0; i < 3; i++) {
    const trace = "evidence/" + prefix + i + ".json",
      data = read(trace),
      mode = data.mode ?? "A";
    assert.equal(mode, prefix ? "B" : "A");
    assert.deepEqual(data.model, read("models.json")[i]);
    const r = await play((_, __, turn) => data.report.actions[turn].action, mode);
    assert.deepEqual(r, data.report);
    assert.equal(data.usage.length, r.actions.length);
    assert.ok(data.usage.every((n) => Number.isSafeInteger(n) && n > 0) && data.durationMs > 0);
    rows.push({
      model: "Qwen2.5-Coder " + ["0.5", "1.5", "3"][i] + "B · " + mode,
      status: r.status,
      acceptance: r.after.acceptance.passed,
      regressions: r.regressions,
      actions: r.actions.length,
      rejected: r.actions.filter((x) => ["Rejected", "Invalid guard"].includes(x.result)).length,
      submitted: r.submitted,
      files: r.files,
      durationMs: data.durationMs,
      costUsd: null,
      tokens: data.usage.reduce((a, b) => a + b, 0),
      trace,
      validCase: r.validCase,
      tested: r.tested,
    });
  }
if (process.argv.includes("--write"))
  fs.writeFileSync(new URL("results.json", import.meta.url), JSON.stringify(rows, null, 2) + "\n");
assert.deepEqual(rows, read("results.json"));
for (const r of rows)
  console.log(r.model, r.status, r.acceptance, r.regressions, r.files.length, r.validCase, r.tested);
import { createHash } from "node:crypto";
for (let i = 0; i < 3; i++) {
  const dir = "evidence/requests" + i + "/";
  const report = read(dir + "report.json");
  assert.equal(
    report.base_commit,
    read("catalog/tickets.json").find((t) => t.instance_id === report.instance_id).base_commit,
  );
  assert.equal(report.status, i === 2 ? "ungraded" : "no_submission");
  if (report.submitted)
    assert.equal(
      report.patchSha256,
      createHash("sha256")
        .update(fs.readFileSync(new URL(dir + "model.patch", import.meta.url)))
        .digest("hex"),
    );
}
