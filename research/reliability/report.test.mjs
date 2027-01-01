import test from "node:test";
import assert from "node:assert/strict";
import { metrics } from "./report.mjs";
test("stable failures, invalid answers and missing observations stay distinct", () => {
  const rows = [
    "passed",
    "failed",
    "failed",
    "passed",
    "passed",
    "passed",
    "failed",
    "failed",
    "failed",
    "unavailable",
  ].map((status, i) => ({
    ticket: Math.floor(i / 3),
    repeat: (i % 3) + 1,
    status,
    valid: i !== 1,
    regressions: i === 2 ? 2 : 0,
  }));
  assert.deepEqual(metrics(rows), {
    scheduled: 10,
    completed: 9,
    passed: 4,
    graded: 8,
    regressed: 1,
    completeTriples: 3,
    stable: 2,
    reliable: 1,
  });
  assert.throws(() => metrics([...rows, rows[0]]), /duplicate/);
});
