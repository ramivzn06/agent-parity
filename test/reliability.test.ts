import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { formatReliability, reliability } from "../src/arena-diff.js";
import { experiment, lab } from "../src/lab.js";
import { example, parseStandard } from "../src/standard.js";
import { tempRepo } from "./helpers.js";

const dir = tempRepo();
let run: Awaited<ReturnType<typeof experiment>>;
beforeAll(async () => {
  run = await experiment(dir, 1);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it("separates functional success, instruction compliance, API and edit counts per agent", () => {
  const input = structuredClone(run);
  const rows = input.rows.filter((r) => r.agent === "repair-search");
  rows[0]!.followed = false;
  rows[1]!.apiPreserved = false;
  rows[2]!.unrelated = 3;
  rows[3]!.testsBeforeCompletion = null;
  rows[4]!.testsBeforeCompletion = false;
  rows[4]!.costUsd = 0.25;
  rows[5]!.costUsd = 0.5;
  const report = reliability(input);
  expect(report.agents[0]).toMatchObject({
    agent: "repair-search",
    total: 6,
    passed: 6,
    followed: 5,
    apiPreserved: 5,
    unrelated: 3,
    trialsWithUnrelatedEdits: 1,
    reliable: 3,
    testsBeforeCompletion: { yes: 4, no: 1, unknown: 1 },
    costUsd: 0.75,
  });
  expect(report.agents[1]).toMatchObject({ agent: "single-edit", total: 6, passed: 3, reliable: 3, costUsd: 0 });
  expect(formatReliability(report)).toContain("reliable 3/6");
  expect(formatReliability(report)).toContain("unknown 1/6");
  input.standard = parseStandard(example.replace("repetitions: 5", "repetitions: 1"));
  expect(reliability(input).agents[0]?.reliable).toBe(1);
});

it("reports unknown cost for partial evidence and rejects negative or invalid amounts", () => {
  const input = structuredClone(run);
  const row = input.rows[0]!;
  row.costUsd = null;
  expect(formatReliability(reliability(input))).toContain("cost unknown");
  Reflect.deleteProperty(row, "costUsd");
  expect(reliability(input).agents.find((a) => a.agent === row.agent)?.costUsd).toBeNull();
  for (const cost of [-1, Infinity, NaN, "2"]) {
    Object.assign(row, { costUsd: cost });
    expect(() => reliability(input)).toThrow(/cost/);
  }
  expect(() => reliability({ ...run, rows: run.rows.slice(1) })).toThrow(/Incomplete/);
});

it("prints valid JSON without returning code or prompt data", async () => {
  const file = path.join(dir, "run.json");
  writeFileSync(file, JSON.stringify(run));
  const stdout = vi.spyOn(process.stdout, "write").mockReturnValue(true);
  try {
    expect(await lab(["history", "--reliability", file, "--json"])).toBe(0);
    const output = String(stdout.mock.calls[0]?.[0]);
    expect(JSON.parse(output)).toEqual(reliability(run));
    expect(output).not.toContain("formula.js");
  } finally {
    stdout.mockRestore();
  }
});

it("rejects conflicting or repeated options and stray positionals", async () => {
  for (const args of [
    ["--export"],
    ["--compare", "b.json", "c.json"],
    ["--reliability", "b.json"],
    ["extra"],
    ["--repeat", "2"],
  ]) {
    await expect(lab(["history", "--reliability", "a.json", ...args])).rejects.toThrow(/Usage|Unsupported/);
  }
});
