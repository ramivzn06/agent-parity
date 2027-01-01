import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import { datasetURL, score, compare, splitTasks, variants, optimize, promptFor } from "./sdk.mjs";
import { start } from "./server.mjs";
const tasks = JSON.parse(fs.readFileSync(datasetURL));
const sample = { id: tasks[0].id, raw: tasks[0].expected };
test("scores strict responses and refuses invalid comparisons", () => {
  assert.equal(score(tasks, [sample]).passed, 1);
  assert.equal(score(tasks, [{ ...sample, raw: "A." }]).format, 0);
  assert.throws(() => score(tasks, [sample, sample]));
  assert.throws(() => compare(tasks, [sample], [{ ...sample, id: tasks[1].id }]));
  assert.equal(promptFor(tasks[0]).includes(tasks[0].choices[0]), true);
  assert.throws(() => variants("é".repeat(2049)));
  assert.throws(() => splitTasks([...tasks, { ...tasks[0], split: "train" }]));
});
test("selection never promotes a validation regression", async () => {
  const tiny = ["train", "test", "test", "test"].map((split, i) => ({
    split,
    id: i,
    family: i,
    domain: "ts",
    prompt: "case" + i,
    expected: "A",
    choices: ["1", "2", "3"],
  }));
  const result = await optimize(tiny, "original", async (message) =>
    message.includes("silently") ? (message.includes("case1") ? "B" : "A") : message.includes("case1") ? "A" : "C",
  );
  assert.equal(result.selected, "checklist");
  assert.equal(result.delta.after, 2);
  assert.equal(result.delta.before, 1);
  assert.equal(result.recommendation, "original");
});
test("loopback API omits answer keys and validates input", async (t) => {
  const app = start();
  await once(app, "listening");
  t.after(() => app.close());
  const base = "http://127.0.0.1:" + app.address().port + "/v1/";
  const sql = await (await fetch(base + "tasks?split=test&domain=sql")).json();
  assert.ok(sql.length && sql.every((x) => x.split === "test" && x.domain === "sql" && !("expected" in x)));
  const post = (route, obj) =>
    fetch(base + route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(obj) });
  assert.equal((await (await post("score", { answers: [sample] })).json()).passed, 1);
  assert.equal((await post("score", { answers: [] })).status, 400);
  assert.equal(
    (await (await post("compare", { before: [sample], after: [{ ...sample, raw: "?" }] })).json()).losses.length,
    1,
  );
  assert.equal((await fetch(base + "tasks", { headers: { origin: "https://example.org" } })).status, 403);
});
