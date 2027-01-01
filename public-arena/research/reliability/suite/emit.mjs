import fs from "node:fs";
import assert from "node:assert/strict";
import { isDeepStrictEqual as same } from "node:util";
import { producers, consumers, samples } from "./generate.mjs";
assert.equal(producers.length, 10);
assert.equal(consumers.length, 10);
const tasks = [],
  reference = [];
const fn = (code) => Function('"use strict"; return (' + code + ")")();
for (const p of producers)
  for (const [i, c] of consumers.entries()) {
    const id = p.name + "-" + String(i + 1).padStart(2, "0");
    const a = fn(p.fixed),
      b = fn(c.fixed),
      oldA = fn(p.broken),
      oldB = fn(c.broken);
    const acceptance = samples.map((values, k) => {
      const input = values.map((v, j) => (j === k % values.length && j !== values.indexOf(-1) ? v : p.reps[v + 1]));
      assert.deepEqual(a(input), values, id + " decode");
      assert.deepEqual(b(values), c.expected[k], id + " expected " + k);
      return { input, mid: values, expected: c.expected[k] };
    });
    const regression = [
      { input: [], expected: [] },
      ...[1, 2, -1, 0]
        .slice(0, i === 0 ? 2 : i === 1 ? 3 : 4)
        .map((x) => ({ input: [x], expected: [i === 5 ? [x, 1] : [6, 9].includes(i) ? 1 : i === 8 ? 0 : x] })),
    ].map((r) => ({ ...r, mid: r.input }));
    const passes = (f, g, row) => {
      try {
        return same(f(structuredClone(row.input)), row.mid) && same(g(f(structuredClone(row.input))), row.expected);
      } catch {
        return false;
      }
    };
    for (const [f, g] of [
      [a, b],
      [oldA, oldB],
      [oldA, b],
      [a, oldB],
    ]) {
      assert.ok(
        regression.every((r) => passes(f, g, r)),
        id + " regressions",
      );
      assert.equal(
        acceptance.every((r) => passes(f, g, r)),
        f === a && g === b,
        id + " one-sided",
      );
    }
    tasks.push({
      id,
      level: Math.floor(i / 2) + 1,
      title: p.name + " · " + c.title,
      issue:
        "Input is an array. A normalizes each element to an integer, preserving order and length. Plain integer inputs stay unchanged. " +
        p.rule +
        " B consumes that integer array. " +
        c.rule +
        " Empty input yields [].",
      a: p.broken,
      b: c.broken,
      acceptance,
      regression,
    });
    reference.push({ id, a: p.fixed, b: c.fixed });
  }
assert.equal(new Set(tasks.map((t) => t.id)).size, 100);
for (const [file, rows] of [
  ["tasks", tasks],
  ["reference", reference],
]) {
  const data = JSON.stringify(rows, null, 2) + "\n";
  const url = new URL("./" + file + ".json", import.meta.url);
  if (process.argv.includes("--write")) fs.writeFileSync(url, data);
  else assert.equal(fs.readFileSync(url, "utf8").replaceAll("\r\n", "\n"), data);
}
console.log(tasks.length + " verified tasks");
