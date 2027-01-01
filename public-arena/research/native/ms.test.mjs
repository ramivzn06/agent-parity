import test from "node:test";
import assert from "node:assert/strict";
import { grade } from "./ms.mjs";

test("ms reproduces the pinned upstream bug and recognizes more than one repair", () => {
  const baseline = grade(String.raw`^((?:\d+)?\-?\d?\.?\d+)`);
  assert.equal(baseline.edited, false);
  assert.equal(baseline.acceptance, 0);
  assert.equal(baseline.regressions, 0);
  assert.equal(baseline.failed.length, 3);
  for (const candidate of [
    String.raw`^((?:\d+)?-?(?:\d+)?\.?\d+)`,
    String.raw`^(-?(?:\d+)?\.?\d+)`,
    String.raw`^(-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+))`,
  ]) {
    const result = grade(candidate);
    assert.equal(result.passed, true);
    assert.equal(result.acceptance, 3);
    assert.equal(result.regressions, 0);
    assert.ok(result.diff.includes("+  var match = /" + candidate));
  }
});

test("ms rejects malformed answers, code, nested repetitions and extra captures", () => {
  for (const answer of [
    null,
    {},
    "",
    "^(.)",
    "^(?:.)",
    "^((a+)+)",
    "^((?:[0-9]+)+)",
    "^(\\d+)/i",
    "^(\\d+|)",
    "^()|()",
    "^(" + "\\d".repeat(80) + ")",
    "^(\\d+)/;process.exit();//",
  ]) {
    const r = grade(answer);
    assert.equal(r.edited, false);
    assert.equal(r.failed[0], "invalid_pattern");
    assert.equal(r.diff, "");
  }
});

test("ms counts preservation failures separately from ticket checks", () => {
  const result = grade(String.raw`^(-?\d+\.\d+)`);
  assert.equal(result.acceptance, 3);
  assert.equal(result.regressions, 2);
  assert.equal(result.passed, false);
});
