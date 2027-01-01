import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { grade } from "./ms.mjs";
import { assess, bytes, patch } from "../work/harness.mjs";
const path = (p) => new URL(p, import.meta.url);
const read = (p) => fs.readFileSync(path(p), "utf8").replaceAll("\r\n", "\n");
const write = (p, obj) => fs.writeFileSync(path(p), JSON.stringify(obj, null, 2) + "\n");
for (const row of read("inputs.sha256").trim().split("\n")) {
  const [hash, file] = row.split("  ");
  assert.equal(createHash("sha256").update(read(file)).digest("hex"), hash);
}
const protocol = JSON.parse(read("protocol.json"));
assert.equal(protocol.maxExtraSpendEUR, 0);
function clsx(answer) {
  const match = /^EDIT src\/index\.js:(3|4|11) \|[ \t]*(.+)$/.exec(answer);
  const original = bytes("src/index.js").toString();
  let source = original;
  if (match) {
    const lines = source.split("\n"),
      i = +match[1] - 1;
    lines[i] = lines[i].match(/^\s*/)[0] + match[2].trim();
    const next = lines.join("\n");
    try {
      if (patch(next)) source = next;
    } catch {}
  }
  const result = assess(source);
  const edited = source !== original;
  const regressions = result.upstream.failed.length + result.regression.failed.length;
  return {
    passed: edited && result.acceptance.passed === 12 && !regressions,
    edited,
    acceptance: result.acceptance.passed,
    regressions,
    diff: patch(source),
    failed: [...(!edited ? ["invalid_edit"] : []), ...Object.values(result).flatMap((group) => group.failed)],
  };
}
const rows = [];
for (const model of protocol.models)
  for (const ticket of protocol.tickets)
    for (let repeat = 1; repeat <= protocol.repetitions; repeat++) {
      const proof = "reports/" + model + "-" + ticket + "-" + repeat + ".json";
      const row = JSON.parse(read(proof));
      assert.deepEqual([row.model, row.modelReported, row.ticket, row.repeat], [model, model, ticket, repeat]);
      assert.ok(["completed", "unavailable"].includes(row.status));
      let gradeResult = null;
      if (row.status === "completed") {
        assert.ok(Number.isInteger(row.durationMs) && row.durationMs > 0);
        assert.ok(typeof row.answer === "string" && row.answer.length < 1024);
        gradeResult = ticket === "clsx" ? clsx(row.answer) : grade(row.answer);
      }
      if (process.argv.includes("--write")) write(proof, { ...row, grade: gradeResult });
      else assert.deepEqual(row.grade, gradeResult);
      const status = gradeResult === null ? "unavailable" : gradeResult.passed ? "passed" : "failed";
      rows.push({ model, ticket, repeat, status, durationMs: row.durationMs ?? null, tokens: row.tokens, proof });
    }
assert.equal(rows.length, 18);
assert.equal(fs.readdirSync(path("reports")).filter((x) => x.endsWith(".json")).length, 18);
if (process.argv.includes("--write")) write("results.json", rows);
assert.deepEqual(rows, JSON.parse(read("results.json")));
for (const model of protocol.models) {
  const hits = rows.filter((r) => r.model === model && r.status === "passed");
  console.log(
    model,
    hits.length,
    "/6",
    rows.filter((r) => r.model === model && r.status === "unavailable").length,
    "unavailable",
  );
}
