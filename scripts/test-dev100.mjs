import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { tasks } from "../public-arena/dev100/tasks.mjs";
import { calibration, grade, question, select } from "../public-arena/dev100/protocol.mjs";
// Evaluate only the repository's fixed, reviewed fixtures. Never use model or submission text as code.
let checks = 0;
for (const [id, , broken, correct, other, tests] of tasks) {
  assert.ok(tests.length >= 3, id);
  checks += tests.length;
  const outcomes = [broken, correct, other].map((expr) => {
    const run = new Function("x", "y", '"use strict";return (' + expr + ")");
    return tests.every(([x, y, expected]) => {
      const inputs = structuredClone([x, y]);
      try {
        return isDeepStrictEqual(run(...inputs), expected) && isDeepStrictEqual(inputs, [x, y]);
      } catch {
        return false;
      }
    });
  });
  assert.deepEqual(outcomes, [false, true, false], id);
}
const q = question(tasks[0]);
assert.equal(grade(q, " " + q.expected + "\n").passed, true);
assert.equal(grade(q, q.expected + ". Extra").passed, false);
assert.equal(grade(q, q.expected + ". Extra").correct, true);
assert.equal(grade(q, "").correct, false);
assert.equal(grade(q, "ABC").correct, false);
const good = calibration.map((t) => question(t).expected),
  bad = good.map(() => "");
assert.equal(select({ direct: bad, checklist: good, contract: good }).style, "checklist");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dev100-"));
const run = (script, args, ok = true) => {
  const p = spawnSync(process.execPath, ["public-arena/dev100/" + script + ".mjs", ...args], { encoding: "utf8" });
  assert.equal(p.status === 0, ok, p.stderr.slice(0, 200));
  return p.stdout;
};
try {
  const sample = JSON.parse(fs.readFileSync("public-arena/dev100/evidence/qwen2.5-coder-0.5b-instruct.json", "utf8"));
  const jobs = run("exchange", ["export"])
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.equal(jobs.length, 330);
  const responses = jobs.reverse().map(({ id }) => {
    const [, phase, style, i] = id.split("/");
    return JSON.stringify({ id, raw: sample[phase][style][i] });
  });
  const source = path.join(dir, "responses.jsonl"),
    target = path.join(dir, "submission.json");
  const args = ["import", source, sample.name, sample.backend, sample.sha256, target];
  fs.writeFileSync(source, responses.join("\n"));
  run("exchange", args);
  assert.deepEqual(JSON.parse(fs.readFileSync(target, "utf8")), sample);
  const result = JSON.parse(run("verify", ["--submission", target]));
  assert.equal(result.selection.length, 3);
  fs.unlinkSync(target);
  responses[1] = responses[0];
  fs.writeFileSync(source, responses.join("\n"));
  run("exchange", args, false);
  sample.answers.direct.pop();
  fs.writeFileSync(target, JSON.stringify(sample));
  run("verify", ["--submission", target], false);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(tasks.length + " tasks · " + checks + " fixture checks · scoring and JSONL round trip passed");
