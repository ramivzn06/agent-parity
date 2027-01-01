import { it, expect } from "vitest";
import fs from "node:fs";
import { main, parseArgs } from "../src/cli.js";
import { globMatch } from "../src/fsutil.js";
import { tempRepo } from "./helpers.js";
it("refuses baseline writes in dry-run", async () => {
  const root = tempRepo();
  expect(await main([root, "--update-baseline", "--dry-run"])).toBe(2);
  expect(fs.readdirSync(root)).toEqual([]);
});
it("keeps help read-only", () => {
  for (const argv of [
    ["why", "--help"],
    ["--help", "sync", "--write"],
    ["explain", "-h"],
  ])
    expect(parseArgs(argv).command).toBe("help");
  expect(() => parseArgs(["init", "one", "two", "--write"])).toThrow();
});
it("matches complete basenames", () => {
  for (const name of ["AGENTS.md", "a/b/AGENTS.md"]) expect(globMatch("**/AGENTS.md", name)).toBe(true);
  expect(globMatch("**/AGENTS.md", "a/NOTAGENTS.md")).toBe(false);
});
