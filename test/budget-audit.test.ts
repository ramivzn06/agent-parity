import { it, expect } from "vitest";
import { tempRepo, write } from "./helpers.js";
import { explainReport } from "../src/explain.js";
it("counts the Codex prefix, excluding later ignored files", () => {
  const root = tempRepo();
  write(root, ".codex/config.toml", "project_doc_max_bytes = 5");
  write(root, "AGENTS.md", "éé");
  write(root, "a/AGENTS.md", "xyz");
  write(root, "a/b/AGENTS.md", "ignored");
  const agent = explainReport(root, "a/b", ["codex"]).agents[0];
  expect(agent?.bytes).toBe(5);
  expect(agent?.instructions[1]?.reason).toContain("1 of 3");
  expect(agent?.instructions[2]?.role).toBe("ignored");
});
it("omits oversized CLAUDE.md and limits imports to four hops", () => {
  const root = tempRepo();
  write(root, "CLAUDE.md", "x".repeat(4194305));
  const files = () =>
    explainReport(root, ".", ["claude"])
      .agents[0]?.instructions.filter((x) => x.role !== "ignored")
      .map((x) => x.path);
  expect(files()).not.toContain("CLAUDE.md");
  write(root, "CLAUDE.md", "@1.md");
  for (let i = 1; i <= 5; i++) write(root, i + ".md", "@" + (i + 1) + ".md");
  expect(files()).toEqual(["CLAUDE.md", "1.md", "2.md", "3.md", "4.md"]);
});
