import { it, expect } from "vitest";
import { runArena, arenaSuite, type ArenaRow } from "../src/arena.js";
import { tempRepo, write } from "./helpers.js";
import path from "node:path";
it("replays the public arithmetic suite with one counterexample and at most one retry", async () => {
  const events: ArenaRow[] = [];
  const rows = await runArena({ repetitions: 2, onRow: (r) => events.push(r) });
  expect(arenaSuite).toBe("arithmetic-v1");
  expect(events).toEqual(rows);
  expect(rows).toHaveLength(24);
  expect(rows.every((r) => r.tests === 6 && r.testsBeforeCompletion && r.loaded && r.costUsd === 0)).toBe(true);
  expect(rows.filter((r) => r.agent === "single-edit" && r.passed)).toHaveLength(6);
  expect(rows.filter((r) => r.agent === "repair-search" && r.passed)).toHaveLength(12);
  const fixed = rows.find((r) => r.agent === "repair-search" && r.task === "discount")!;
  expect(fixed).toMatchObject({ firstPass: false, passed: true, failed: 0, unrelated: 0 });
  expect(fixed.correction).toContain("/ 100");
  expect(fixed.error).toContain("expected");
  expect(rows.slice(0, 12).map((r) => r.answer)).toEqual(rows.slice(12).map((r) => r.answer));
});
it("interprets submitted expressions, checks scope, records cost and omits invalid text", async () => {
  const root = tempRepo();
  write(
    root,
    "agent.mjs",
    `
import fs from 'node:fs';
const {task,previous,examples}=JSON.parse(fs.readFileSync(0,'utf8'));
if(!fs.existsSync('AGENTS.md')||fs.existsSync("extra")||examples.length>3)process.exit(1);
const exp=({lineTotal:"x*y",remaining:"x-y",discount:"x*y/100",midpoint:previous?"(x+y)/2":"x+y",leftover:"process.exit(77) /* PRIVATE */",inclusiveDays:"(y-x)+1"})[task];
if(task==="lineTotal")fs.writeFileSync("extra","private");
console.log(JSON.stringify({source:"export function "+task+"(x, y) { return "+exp+"; }",costUsd:0.01}));
`,
  );
  const rows = await runArena({ repetitions: 1, adapters: ["fixture=" + path.join(root, "agent.mjs")] });
  expect(rows).toHaveLength(6);
  expect(rows[0]).toMatchObject({
    passed: false,
    failed: 0,
    unrelated: 1,
    followed: false,
    costUsd: 0.02,
    loaded: null,
    testsBeforeCompletion: null,
  });
  expect(rows[1]).toMatchObject({ passed: true, firstPass: true, costUsd: 0.01 });
  expect(rows[2]).toMatchObject({ passed: true, firstPass: false, costUsd: 0.02 });
  expect(rows[4]).toMatchObject({ passed: false, failed: 6, followed: false, error: "Unsupported expression" });
  expect(JSON.stringify(rows)).not.toContain("PRIVATE");
  expect(rows[5]?.passed).toBe(true);
});
it("rejects malformed or unavailable runners instead of counting infrastructure failures as answers", async () => {
  const root = tempRepo();
  write(root, "bad.mjs", 'console.log("PRIVATE")');
  await expect(runArena({ repetitions: 0 })).rejects.toThrow();
  await expect(runArena({ repetitions: 1, adapters: ["bad"] })).rejects.toThrow();
  await expect(runArena({ repetitions: 1, adapters: ["fixture=" + path.join(root, "bad.mjs")] })).rejects.toThrow(
    "Adapter failed",
  );
});
