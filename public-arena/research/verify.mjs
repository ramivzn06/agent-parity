import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { datasetURL, score, compare, splitTasks, variants } from "./sdk.mjs";
const dataset = fs.readFileSync(datasetURL, "utf8").replaceAll("\r\n", "\n");
const digest = createHash("sha256").update(dataset).digest("hex");
assert.equal(digest, "dce21cb8afa76df33ca097459d759cc8e6d69ff26a22ba50b10068e3e096a82f");
const tasks = JSON.parse(dataset);
const { train, test } = splitTasks(tasks);
assert.equal(train.length, 20);
assert.equal(test.length, 80);
const read = (file) => JSON.parse(fs.readFileSync(new URL("./evidence/" + file + ".json", import.meta.url)));
for (const suffix of ["", "15"]) {
  const run = read("qwen" + suffix),
    exp = read("optimized" + suffix);
  for (const r of [run, exp]) {
    assert.equal(r.suite, "dev1000-v1");
    assert.equal(r.sha256, digest);
    assert.deepEqual(r.settings, { model: "Qwen", temperature: 0, seed: 42, max_tokens: 8 });
  }
  assert.deepEqual(
    run.answers.map((a) => a.id),
    tasks.map((t) => t.id),
  );
  const { rows, ...summary } = score(tasks, run.answers);
  assert.deepEqual(run.summary, summary);
  const r = exp.result;
  assert.deepEqual(
    r.trials.map((x) => x.id),
    variants("test").map((x) => x.id),
  );
  for (const trial of r.trials) {
    const s = score(train, trial.answers);
    assert.equal(s.missing, 0);
    assert.equal(trial.passed, s.passed);
  }
  const best = r.trials.reduce((a, b) => (a.passed >= b.passed ? a : b));
  assert.equal(r.selected, best.id);
  const delta = compare(test, r.original, r.candidate);
  assert.equal(delta.total, test.length);
  assert.deepEqual(r.delta, delta);
  if (r.selected === "original") assert.deepEqual(r.original, r.candidate);
  assert.equal(r.recommendation, delta.after > delta.before && !delta.losses.length ? r.selected : "original");
  console.log(
    "Qwen",
    suffix ? "1.5B" : "0.5B",
    summary.passed + "/1000",
    r.selected,
    delta.before,
    "→",
    delta.after,
    "of 80",
    r.recommendation,
  );
}
