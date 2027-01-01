import { rmSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { compareRuns } from "../src/arena-diff.js";
import { experiment } from "../src/lab.js";
import { example, parseStandard } from "../src/standard.js";
import { tempRepo } from "./helpers.js";

const dir = tempRepo();
type Run = Awaited<ReturnType<typeof experiment>>;
let base: Run;
beforeAll(async () => {
  base = await experiment(dir, 1);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it("matches rows by identity independently of file order", () => {
  const candidate = structuredClone(base);
  candidate.rows.reverse();
  expect(compareRuns(base, candidate)).toMatchObject({
    regressions: 0,
    improvements: 0,
    unchanged: 12,
    changes: [],
  });
});

it("reports a regression even when an improvement keeps the same agent's overall score flat", () => {
  const candidate = structuredClone(base);
  const loss = candidate.rows.find((row) => row.agent === "single-edit" && row.passed)!;
  const gain = candidate.rows.find((row) => row.agent === "single-edit" && !row.passed)!;
  Object.assign(loss, { passed: false, firstPass: false, failed: 1 });
  Object.assign(gain, { passed: true, failed: 0 });
  const result = compareRuns(base, candidate);
  expect(result).toMatchObject({ regressions: 1, improvements: 1, unchanged: 10 });
  expect(result.changes).toHaveLength(2);
});

it("counts a task once when both of its trials regress", async () => {
  const repeated = await experiment(dir, 2);
  const candidate = structuredClone(repeated);
  const target = candidate.rows.find((row) => row.passed)!;
  for (const row of candidate.rows) {
    if (row.agent === target.agent && row.task === target.task) {
      Object.assign(row, { passed: false, firstPass: false, failed: 1 });
    }
  }
  expect(compareRuns(repeated, candidate)).toMatchObject({ regressions: 1, improvements: 0, unchanged: 11 });
});

it("rejects malformed, incomplete or incompatible evidence on either side", () => {
  const [first, ...rest] = base.rows;
  const standard = parseStandard(example.replace("repetitions: 5", "repetitions: 1"));
  for (const invalid of [
    null,
    {},
    { ...base, suite: "future-suite" },
    { ...base, standard },
    { ...base, rows: rest },
    { ...base, rows: [rest[0], ...rest] },
    { ...base, rows: [{ ...first, passed: "false" }, ...rest] },
    { ...base, rows: [{ ...first, instruction: "Changed instruction" }, ...rest] },
  ]) {
    expect(() => compareRuns(base, invalid)).toThrow();
    expect(() => compareRuns(invalid, base)).toThrow();
  }
});

it("recomputes policy eligibility instead of trusting a stale ranking or violations array", () => {
  const standard = parseStandard(example.replace("repetitions: 5", "repetitions: 1"));
  const original = { ...base, standard };
  const changed = structuredClone(original);
  changed.standard.policies.reverse();
  const target = changed.rows.find((r) => r.passed)!;
  target.testsBeforeCompletion = null;
  expect(compareRuns(original, changed)).toMatchObject({
    regressions: 1,
    changes: [{ agent: target.agent, task: target.task, before: 1, after: 0 }],
  });
});
