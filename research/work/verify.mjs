import fs from "node:fs";
import assert from "node:assert/strict";
import { execute } from "./harness.mjs";
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const reference = JSON.parse(read("report.json"));
for (let i = 1; i <= 6; i++) {
  const { protocol, settings, responses } = JSON.parse(read("trials/" + i + ".json"));
  const report = await execute(settings.model, (_, turn) => responses[turn], protocol);
  assert.equal(report.actions.length, responses.length);
  assert.equal(report.status, i < 5 ? "failed" : "passed");
  assert.equal(report.before.acceptance.passed, 0);
  assert.equal(report.before.upstream.passed, 47);
  if (i >= 5) {
    assert.deepEqual(report, reference);
    assert.equal(report.diff, read("change.patch"));
    assert.deepEqual(
      ["acceptance", "regression", "upstream"].map((key) => report.after[key].passed),
      [12, 16, 47],
    );
  } else assert.equal(report.diff, "");
  console.log(i, protocol, settings.temperature, report.status, report.after.acceptance.passed + "/12");
}
