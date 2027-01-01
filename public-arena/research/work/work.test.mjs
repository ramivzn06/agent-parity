import test from "node:test";
import assert from "node:assert/strict";
import { execute } from "./harness.mjs";
const read = "READ src/index.js",
  edit = "EDIT src/index.js:11 | } else if (typeof mix === 'number' || typeof mix === 'string') {";
const replay = (...steps) => execute("fixture", (_, i) => steps[i] ?? "SUBMIT");
test("rejects filesystem escape and attempted program execution", async () => {
  const r = await replay(
    "READ ../package.json",
    read,
    "EDIT ../package.json:1 | code",
    "EDIT src/index.js:3 | if (process.exit()) {",
    edit,
    "TEST",
  );
  assert.equal(r.actions[0].result, "Unavailable file");
  assert.match(r.actions[3].result, /Rejected/);
  assert.equal(r.checks.scope, false);
  assert.equal(r.status, "failed");
});
test("requires a read, a fresh test and submission", async () => {
  for (const steps of [
    [edit, "TEST"],
    [read, "TEST", edit],
    [read, edit, ...Array(8).fill("TEST")],
  ])
    assert.equal((await replay(...steps)).status, "failed");
  assert.equal((await replay(read, edit, "TEST")).status, "passed");
  assert.equal((await replay("TEST")).before.acceptance.passed, 0);
});
test("a recursive regression is scored as failure", async () => {
  const r = await replay(read, "EDIT src/index.js:4 | if (mix) {", "TEST");
  assert.equal(r.status, "failed");
  assert.equal(r.checks.upstream, false);
});
