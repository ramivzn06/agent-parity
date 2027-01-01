import { writeBaseline } from "../src/adopt.js";
import { it, expect } from "vitest";
import { tempRepo, write } from "./helpers.js";
import { analyze, type AnalyzeOptions } from "../src/report.js";
it("detects explicit cross-file opposites only on demand", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Always use pnpm.");
  const rule = ".cursor/rules/build.mdc";
  write(root, rule, "---\nalwaysApply: true\n---\n- Never use pnpm.");
  const run = (o: AnalyzeOptions = {}) => analyze(root, o).report.findings.filter((f) => f.id === "CON01");
  expect(run()).toEqual([]);
  expect(run({ conflicts: true })[0]?.message).toContain(rule + ":4");
  expect(run({ conflicts: true, changed: new Set([rule]) })).toHaveLength(1);
  expect(run({ conflicts: true, ignore: [rule] })).toEqual([]);
  expect(run({ conflicts: true, agents: ["codex"] })).toEqual([]);
  for (const text of [
    "~~~\nNever use pnpm\n~~~",
    "Never use npm",
    "Never use pnpm in CI",
    "Always use pnpm",
    "<!-- Never use pnpm -->",
  ]) {
    write(root, "CLAUDE.md", text);
    expect(run({ conflicts: true, ignore: [rule] })).toEqual([]);
  }
  write(root, rule, "---\nalwaysApply: false\n---\nNever use pnpm.");
  expect(run({ conflicts: true })).toEqual([]);
});

function check(root: string, options: AnalyzeOptions = {}) {
  return analyze(root, { conflicts: true, ...options }).report.findings.filter((f) => f.id === "CON01");
}

it("respects explicitly different files, scoped sections and either side's suppressions", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Always use npm.");
  for (const text of [
    "@AGENTS.md\n<!-- agent-specific -->\nNever use npm.",
    "# Docs\n## General\nNever use npm.",
    "<!-- agent-parity-disable-next-line CON01 -->\nNever use npm.",
    "<!-- documentation\nNever use npm.\n-->",
  ]) {
    write(root, "CLAUDE.md", text);
    expect(check(root)).toEqual([]);
  }
  write(root, "CLAUDE.md", "@AGENTS.md\n# Docs\nNever use npm.\n# General\nNever use npm.\nNever use npm.");
  expect(check(root).map((f) => f.line)).toEqual([5]);
  write(root, "AGENTS.md", "<!-- agent-parity-disable CON01 -->\nAlways use npm.");
  expect(check(root)).toEqual([]);
});

it("keeps a stable baseline when either line moves or --changed swaps the primary location", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Always use yarn.");
  write(root, "CLAUDE.md", "Never use yarn.");
  const findings = check(root);
  expect(findings).toHaveLength(1);
  writeBaseline(root, findings);
  write(root, "AGENTS.md", "\nAlways use yarn.");
  write(root, "CLAUDE.md", "\n\nNever use yarn.");
  expect(check(root)).toEqual([]);
  expect(check(root, { changed: new Set(["AGENTS.md"]) })).toEqual([]);
  expect(check(root, { baseline: false })[0]?.message).toContain("CLAUDE.md:3");
  write(root, "CLAUDE.md", "Always use yarn.");
  write(root, "AGENTS.md", "Never use yarn.");
  expect(check(root)).toHaveLength(1);
});

it("can identify a changed second witness even when an unchanged file sorts first", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Always use bun.");
  write(root, "CLAUDE.md", "Always use bun.");
  write(root, "GEMINI.md", "Never use bun.");
  expect(check(root, { changed: new Set(["CLAUDE.md"]) }).map((f) => f.file)).toEqual(["CLAUDE.md"]);
});

it("limits per-file input and returned examples", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Always use npm.");
  const rule = (i: number) => ".claude/rules/" + i + ".md";
  write(root, rule(0), "Never use npm.\n".padEnd(65537));
  expect(check(root)).toEqual([]);
  write(root, rule(0), "Never use npm.\n".padEnd(65536));
  expect(check(root)).toHaveLength(1);
  for (let i = 1; i <= 21; i++) write(root, ".claude/rules/" + i + ".md", "Always use npm.");
  expect(check(root)).toHaveLength(20);
});
