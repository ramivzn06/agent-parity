import { it, expect } from "vitest";
import { evaluate, tasks, bench } from "../src/bench.js";
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { tempRepo, write } from "./helpers.js";
it("pairs conditions, reverses order and keeps raw output private", async () => {
  const r = await evaluate(
    [
      { name: "a", identity: "x", kind: "simulation", run: async (t, g) => (g ? t.expected : "PRIVATE") },
      {
        name: "b",
        identity: "y",
        kind: "simulation",
        run: async () => {
          throw Error("PRIVATE");
        },
      },
    ],
    2,
  );
  expect(r.rows).toHaveLength(tasks.length * 8);
  expect(r.summary[0]).toMatchObject({ guided: 12, control: 0, delta: 12 });
  expect(r.summary[1]).toMatchObject({ errors: 24, delta: null });
  expect(r.rows[24]?.condition).toBe("guided");
  expect(JSON.stringify(r)).not.toContain("PRIVATE");
});
it("requires explicit runners and validates limits before starting", async () => {
  for (const a of [
    [],
    ["--local", "x=https://external"],
    ["--demo", "--repeat", "12"],
    ["--demo", "--min-pass", "101"],
    ["--demo", "--json", "--jsonl"],
    ["--local", "x=9000", "--local", "x=9001"],
  ])
    await expect(bench(a)).rejects.toThrow();
});
it("runs a trusted adapter in fresh synthetic directories and gates CI", () => {
  const root = tempRepo(),
    cli = path.resolve("dist/cli.js");
  write(
    root,
    "demo.mjs",
    'import fs from "node:fs"; if(fs.existsSync("seen"))process.exit(2); fs.writeFileSync("seen",""); console.log(fs.existsSync("AGENTS.md")?"pnpm test":"sample");',
  );
  const run = spawnSync(
    process.execPath,
    [cli, "bench", "--adapter", "fixture=demo.mjs", "--json", "--min-pass", "100"],
    { cwd: root, encoding: "utf8" },
  );
  expect(run.status).toBe(1);
  expect(JSON.parse(run.stdout).summary[0]).toMatchObject({ guided: 1, control: 0, errors: 0 });
  const rows = execFileSync(process.execPath, [cli, "bench", "--demo", "--jsonl"], { encoding: "utf8" })
    .trim()
    .split("\n");
  expect(rows.length).toBe(12);
  expect(rows.every((line) => JSON.parse(line).kind === "simulation")).toBe(true);
});
