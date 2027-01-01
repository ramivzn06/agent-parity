import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { browserRun, rankRows } from "../src/browser-arena.js";
import { runArena } from "../src/arena.js";

it("reproduces all the CLI decisions, feedback and costs in memory", async () => {
  const cli = await runArena({ repetitions: 2 });
  const web = browserRun(2);
  const normalize = <T extends { durationMs: number }>(x: T) => ({ ...x, durationMs: 0 });
  expect(web.rows.map(normalize)).toEqual(cli.map((x) => normalize({ ...x, violations: [] })));
  expect(web.ranking.map(normalize)).toEqual(rankRows(cli).map(normalize));
  expect(web.ranking.map((r) => [r.agent, r.firstPass, r.recovered, r.passed])).toEqual([
    ["repair-search", 6, 6, 12],
    ["single-edit", 6, 0, 6],
  ]);
  expect(web.environment).toBe("browser");
  expect(browserRun(1).id).not.toEqual(web.id);
});
it("limits repetitions and needs no Node modules or dynamic code", () => {
  for (const n of [0, -1, 1.5, NaN, 11]) expect(() => browserRun(n)).toThrow();
  expect(readFileSync("src/browser-arena.ts", "utf8")).not.toMatch(
    /^import\s|\b(eval|require|fetch)\(|new Function\(/m,
  );
});
