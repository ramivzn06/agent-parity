import { it, expect } from "vitest";
import { analyze, formatText, formatJson } from "../src/report.js";
import { tempRepo, write } from "./helpers.js";
it("puts the decision first and keeps evidence available without mutating JSON", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Shared");
  write(root, "CLAUDE.md", "See AGENTS.md");
  const { report } = analyze(root, {});
  const snapshot = formatJson(report);
  const narrow = formatText(report, { width: 48 });
  expect(narrow.indexOf("ERROR INS02")).toBeLessThan(narrow.indexOf("Project sources"));
  expect(narrow).toContain("agent-parity doctor");
  expect(narrow).toContain("Skills – · MCP –");
  expect(narrow).not.toContain("https://");
  expect(formatText(report, { details: true })).toContain("https://code.claude.com");
  expect(formatJson(report)).toEqual(snapshot);
});
it("distinguishes an empty project from verified instruction coverage", () => {
  const { report } = analyze(tempRepo(), {});
  expect(formatText(report)).toContain("No instructions found");
  expect(formatText(report)).toContain("agent-parity init");
});
