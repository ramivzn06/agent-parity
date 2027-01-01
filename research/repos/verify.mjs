import { readFileSync } from "node:fs";
import { collect, model, result, score, settings } from "./experiment.mjs";
import assert from "node:assert/strict";
const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
const record = read("repo-answers.json");
assert.equal(record.name, model.name);
assert.equal(record.sha256, model.sha256);
assert.deepEqual(record.settings, settings);
assert.equal(record.backend, "b12110-cd959bae9");
const items = await collect();
assert.equal(record.answers.length, items.length);
const report = result(items, [record]);
assert.deepEqual(report, read("results.json"));
for (const { repo, before, after } of items)
  console.log(repo, before.passed + "/" + before.total + " → " + after.passed + "/" + after.total);
for (const { name, passed, total } of report.models) console.log(name, passed + "/" + total);
if (process.argv[2]) {
  const extra = JSON.parse(readFileSync(process.argv[2], "utf8"));
  assert.equal(extra.answers.length, items.length);
  console.log("Additional submission", score(items, extra));
}
