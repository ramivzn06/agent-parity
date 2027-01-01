import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { tempRepo, write } from "./helpers.js";
import { compareRevisions, formatRegressions } from "../src/regressions.js";
it("compares committed branches and dirty trees without switching branches", () => {
  const root = tempRepo(),
    git = (...args: string[]) =>
      execFileSync("git", ["-C", root, "-c", "user.name=Test", "-c", "user.email=test@example.org", ...args], {
        encoding: "utf8",
      });
  git("init", "-q");
  write(root, "AGENTS.md", "Shared.");
  write(root, "CLAUDE.md", "@AGENTS.md");
  git("add", ".");
  git("commit", "-qm", "before");
  git("branch", "stable");
  write(root, "CLAUDE.md", "See AGENTS.md");
  git("commit", "-qam", "after");
  write(root, "CLAUDE.md", "@AGENTS.md\nNow restored");
  const state = git("status", "--short");
  const diff = compareRevisions(root, "stable", "HEAD", { agents: ["claude"] });
  expect(diff.agents[0]?.lost).toContain("AGENTS.md");
  expect(diff.introduced.map((x) => x.id)).toContain("INS02");
  expect(formatRegressions(diff)).toContain("Lost: AGENTS.md");
  expect(compareRevisions(root, "HEAD", undefined).resolved.map((x) => x.id)).toContain("INS02");
  expect(() => compareRevisions(root, "bad-ref", undefined)).toThrow(/Git/);
  expect(git("status", "--short")).toEqual(state);
});
