import { it, expect } from "vitest";
import { tempRepo, write, symlink } from "./helpers.js";
import { analyze, scoreOf, shouldFail } from "../src/report.js";
import { formatGithub } from "../src/reporters.js";
import { parseArgs } from "../src/cli.js";
import { findUnsupportedInterpolation } from "../src/secrets.js";
import { scanRepo } from "../src/scan.js";
import { explainReport } from "../src/explain.js";
it("keeps experimental suggestions advisory under strict settings", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Always use pnpm.");
  write(root, "CLAUDE.md", "Never use pnpm.");
  const original = analyze(root).report;
  const report = analyze(root, { conflicts: true, severity: { CON01: "error" } }).report;
  const findings = report.findings.filter((f) => f.id === "CON01");
  expect(findings).toHaveLength(1);
  expect(findings[0]?.severity).toBe("info");
  expect(report.score).toBe(original.score);
  expect(scoreOf(findings)).toBe(100);
  expect(shouldFail(findings, "warn")).toBe(false);
  expect(analyze(root, { conflicts: true, severity: { CON01: "off" } }).report.findings).toEqual(original.findings);
});
it("escapes file and message delimiters in annotations", () => {
  const report = analyze(tempRepo()).report;
  report.findings = [{ id: "INS02", severity: "error", file: "a,b:c", message: "x%\ny", agents_affected: ["claude"] }];
  expect(formatGithub(report)).toContain("file=a%2Cb%3Ac,title=INS02::x%25%0Ay");
});
it("keeps flags separate from positional paths", () => {
  expect(parseArgs(["explain", "--json"])).toMatchObject({ json: true, explainDir: "." });
  expect(() => parseArgs(["why", "--json"])).toThrow(/requires a path/);
});
it("recognizes OpenCode env references without a dollar", () => {
  const root = tempRepo();
  for (const token of ["{env:KEY}", "${env:KEY}"]) {
    write(
      root,
      "opencode.json",
      JSON.stringify({ mcp: { docs: { type: "local", command: ["node"], environment: { TOKEN: token } } } }),
    );
    expect(findUnsupportedInterpolation(scanRepo(root))).toHaveLength(token.startsWith("$") ? 1 : 0);
  }
});
it("keeps legacy global rules when no replacement exists", () => {
  const root = tempRepo();
  write(root, ".windsurf/global_rules.md", "test");
  expect(explainReport(root, ".", ["windsurf"]).agents[0]?.rules[0]?.path).toBe(".windsurf/global_rules.md");
});
it.skipIf(process.platform === "win32")("does not infer Gemini context from a linked subdirectory", () => {
  const root = tempRepo();
  write(root, ".gemini/settings.json", '{"context":{"fileName":"CONTEXT.md"}}');
  write(root, "sub/CONTEXT.md", "local");
  symlink(root, "CONTEXT.md", "sub/CONTEXT.md");
  expect(analyze(root).report.agents.gemini?.instructions).not.toContain("CONTEXT.md");
});
import { applyInit, planInit } from "../src/init.js";
import { writeBaseline } from "../src/adopt.js";
import path from "node:path";
import fs from "node:fs";
it.skipIf(process.platform === "win32")("checks linked parents before init or baseline writes", () => {
  const root = tempRepo(),
    other = tempRepo();
  write(other, "CLAUDE.md", "Use pnpm.");
  symlink(root, ".claude", other);
  expect(() => applyInit(root, planInit(root, ["claude"]))).toThrow(/linked/);
  expect(fs.existsSync(path.join(root, "AGENTS.md"))).toBe(false);
  symlink(root, ".agent-parity-baseline.json", path.join(other, "missing"));
  expect(() => writeBaseline(root, [])).toThrow(/linked/);
  expect(fs.readdirSync(other)).toEqual(["CLAUDE.md"]);
});
import { formatText } from "../src/report.js";
it("recommends the same relative import in the text and the patch", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Always run tests.");
  write(root, ".claude/CLAUDE.md", "See AGENTS.md");
  const report = analyze(root).report;
  expect(formatText(report)).toContain("fix: add @../AGENTS.md");
  expect(report.findings.find((f) => f.id === "INS02")?.fix?.contents).toContain("@../AGENTS.md");
});
it("does not mistake a Gemini code example for an active import", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Shared.");
  write(root, "GEMINI.md", "Example: `@AGENTS.md`");
  expect(planInit(root, ["gemini"]).find((op) => op.path === "GEMINI.md")?.contents).toMatch(/^@AGENTS.md/);
});
