import test from "node:test";
import assert from "node:assert/strict";
import { play } from "./arena.mjs";
const run = (example, final) =>
  play(
    (_, __, i) =>
      [
        "READ src/index.js",
        "READ test/index.js",
        "EDIT src/index.js:11 | } else if (typeof mix === 'number' || typeof mix === 'string') {",
        example,
        "TEST",
        final,
        "SUBMIT",
      ][i],
  );
test("two files and red-to-green test required", async () => {
  const good = await run("CASE nested red red", "SUBMIT");
  assert.equal(good.status, "passed");
  assert.equal(good.files.length, 2);
  for (const cmd of ["CASE nested red blue", "CASE direct red red;exit()", "READ ../test"])
    assert.equal((await run(cmd, "SUBMIT")).status, "failed");
  assert.equal((await run("CASE nested red red", "CASE direct red red")).status, "failed");
});
