import { it, expect } from "vitest";
import { contextReport, formatContext } from "../src/context.js";
import { tempRepo, write } from "./helpers.js";

it("counts repeated paragraphs per agent without echoing private text or charging conditional rules", () => {
  const root = tempRepo();
  const repeated = "Respect project formatting.";
  write(root, "AGENTS.md", repeated);
  write(root, "CLAUDE.md", "@AGENTS.md\n\n" + repeated);
  write(root, ".claude/rules/auth.md", "---\npaths: src/**\n---\n" + repeated);
  write(root, "other/.claude/rules/auth.md", repeated);
  const report = contextReport(root, ".", ["claude", "codex"]);
  expect(report.agents[0]?.duplicateTokens).toBe(Math.ceil(Buffer.byteLength(repeated) / 4));
  expect(report.agents[0]?.duplicates).toHaveLength(1);
  expect(report.agents[0]?.sources).toHaveLength(2);
  expect(report.agents[1]?.duplicateTokens).toBe(0);
  expect(JSON.stringify(report)).not.toContain(repeated);
  expect(formatContext(report)).toContain("tokens repeated");
  expect(formatContext(report)).toContain("Estimate");
});

it("counts UTF-8 bytes within the Codex budget and flags partial sources", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "éé");
  write(root, "pkg/AGENTS.md", "12345678");
  write(root, ".codex/config.toml", "project_doc_max_bytes = 6");
  const a = contextReport(root, "pkg", ["codex"]).agents[0]!;
  expect(a.bytes).toBe(6);
  expect(a.tokens).toBe(2);
  expect(a.unchecked).toEqual(["pkg/AGENTS.md"]);
  expect(a.duplicates).toEqual([]);
  expect(() => contextReport(root, "../", ["codex"])).toThrow(/inside/);
});
