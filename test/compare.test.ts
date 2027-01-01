import { it, expect } from "vitest";
import { compareAgents, formatComparison } from "../src/compare.js";
import { tempRepo, write, symlink, skill } from "./helpers.js";

it("compares loaded paths and imports without counting shadowed paths", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Shared");
  write(root, "CLAUDE.md", "See AGENTS.md");
  const result = compareAgents(root, ".", ["claude", "codex"]);
  expect(result.instructions).toEqual({ shared: [], leftOnly: ["CLAUDE.md"], rightOnly: ["AGENTS.md"] });
  expect(formatComparison(result)).toContain("Claude Code skips AGENTS.md");
  write(root, "CLAUDE.md", "@AGENTS.md");
  const linked = compareAgents(root, ".", ["codex", "claude"]);
  expect(linked.instructions).toEqual({ shared: ["AGENTS.md"], leftOnly: [], rightOnly: ["CLAUDE.md"] });
  expect(linked.right.instructions[1]?.role).toBe("import");
  expect(formatComparison(linked)).toContain("imported from CLAUDE.md");
});
it("resolves the package scope, separates conditional rules, and omits MCP values", () => {
  const root = tempRepo();
  write(root, "pkg/AGENTS.md", "shared");
  write(root, ".cursor/rules/test.mdc", "---\nalwaysApply: true\n---\nTest");
  write(root, ".cursor/rules/doc.mdc", "---\nalwaysApply: false\n---\nDoc");
  skill(root, ".cursor/skills", "docs");
  write(root, ".cursor/mcp.json", JSON.stringify({ mcpServers: { docs: { command: "sensitive" } } }));
  const result = compareAgents(root, "pkg", ["cursor", "codex"]);
  expect(result.instructions.shared).toEqual(["pkg/AGENTS.md"]);
  expect(result.rules.leftOnly).toEqual([".cursor/rules/test.mdc"]);
  expect(result.conditionalRules.leftOnly).toEqual([".cursor/rules/doc.mdc"]);
  expect(result.skills.leftOnly).toEqual(["docs"]);
  expect(result.mcp.leftOnly).toEqual(["docs"]);
  expect(result.left.mcpSources).toEqual([{ file: ".cursor/mcp.json", servers: ["docs"] }]);
  expect(JSON.stringify(result)).not.toContain("sensitive");
});
it.skipIf(process.platform === "win32")("matches linked instruction files by local target", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "hello");
  symlink(root, "CLAUDE.md", "AGENTS.md");
  const report = compareAgents(root, ".", ["claude", "codex"]);
  expect(report.instructions.shared).toEqual(["AGENTS.md"]);
  expect(formatComparison(report)).toContain("CLAUDE.md → AGENTS.md");
  symlink(root, "external", tempRepo());
  expect(() => compareAgents(root, "external", ["claude", "codex"])).toThrow(/directory/);
});
it("rejects duplicate or missing agents and invalid directories", () => {
  const root = tempRepo();
  expect(() => compareAgents(root, ".", ["claude", "claude"])).toThrow(/distinct/);
  expect(() => compareAgents(root, ".", ["codex"])).toThrow(/distinct/);
  for (const dir of ["missing", ".."]) expect(() => compareAgents(root, dir, ["claude", "codex"])).toThrow(/directory/);
});
it("opens with a concrete next step and omits empty categories", () => {
  const root = tempRepo();
  write(root, ".claude/CLAUDE.md", "See AGENTS.md.");
  write(root, "AGENTS.md", "Shared");
  const output = formatComparison(compareAgents(root, ".", ["codex", "claude"]));
  expect(output.split("\n")[1]).toContain("Claude Code skips AGENTS.md");
  expect(output).toContain("@../AGENTS.md");
  expect(output).not.toContain("Skills by name");
});
import { parseArgs } from "../src/cli.js";
it("accepts a scoped comparison and rejects incomplete or mutating requests", () => {
  expect(parseArgs(["compare", "claude", "codex", "packages/api", "--json"])).toMatchObject({
    agents: ["claude", "codex"],
    explainDir: "packages/api",
    json: true,
  });
  for (const args of [["claude"], ["claude", "bogus"], ["claude", "codex", "--write"]])
    expect(() => parseArgs(["compare", ...args])).toThrow();
});
