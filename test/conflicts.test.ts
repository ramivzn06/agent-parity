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

import { conflicts } from "../src/conflicts.js";
import { scanRepo } from "../src/scan.js";
function pair(a: string, b: string, semantic = false) {
  const root = tempRepo();
  write(root, "AGENTS.md", a);
  write(root, "CLAUDE.md", b);
  return conflicts(scanRepo(root), ["claude", "codex"], [], undefined, semantic);
}
it.each([
  ["CON01", "Only use npm.", "Always use pnpm."],
  ["CON02", "Always use Node.js 22.", "Only use Node 18."],
  ["CON02", "Use Python 3.12.", "Use Python 3.11."],
  ["CON02", "Never use Node 18.", "Use Node.js 18.5."],
  ["CON03", "Always run `npm test`.", "Do not run npm test."],
  ["CON03", "Run only pytest.", "Run jest."],
  ["CON04", "Only use Prettier for formatting.", "Use Biome for formatting."],
  ["CON04", "Use Black.", "Never format with Black."],
  ["CON05", "Only work on feature/next.", "Work on main."],
  ["CON05", "Always push to main.", "Never push to main."],
  ["CON06", "Always update ./src/a.ts.", "Do not modify `src/a.ts`."],
  ["CON07", "Run tests before every commit.", "Never run tests before committing."],
])("recognizes %s in %s versus %s", (id, a, b) => {
  for (const [left, right] of [
    [a, b],
    [b, a],
  ] as const) {
    const actual = pair(left, right);
    expect(actual).toHaveLength(1);
    expect(actual[0]).toMatchObject({ id, severity: "info", file: "CLAUDE.md", line: 1 });
    expect(actual[0]?.message).toContain("AGENTS.md:1");
    expect(actual[0]?.message).toContain("CLAUDE.md:1");
    expect(pair("<!-- agent-parity-disable-next-line " + id + " -->\n" + left, right)).toEqual([]);
  }
});
it.each([
  ["Use Node.js 22.1.", "Use Node 22."],
  ["Use Node 18.", "Never use Node 18.5."],
  ["Only use Node 18+.", "Use Node 22."],
  ["Never use Python 3.", "Never use Python 2."],
  ["Never run npm test in CI.", "Always run npm test."],
  ["Run npm test.", "Run pnpm test."],
  ["Use Prettier.", "Use Biome."],
  ["Commit to main.", "Never push to main."],
  ["Only edit src/a.ts.", "Never modify src/a.ts."],
  ["Update src/a.ts.", "Never edit src/b.ts."],
  ["Run tests before committing.", "Run tests after committing."],
  ["Run tests before committing.", "Never run lint before committing."],
])("ignores compatible or unsupported instructions %s / %s", (a, b) => {
  expect(pair(a, b, true)).toEqual([]);
});
it.each([
  ["pnpm is mandatory.", "Ne jamais utiliser pnpm.", "CON01"],
  ["You must use Node 18.", "Utiliser Node 20.", "CON02"],
  ["Agents have to execute pytest.", "Do not run pytest.", "CON03"],
  ["Leave README.md untouched.", "Modifier README.md.", "CON06"],
  ["Exécuter les tests avant chaque commit.", "Skip tests before committing.", "CON07"],
])("requires opt-in for local paraphrases %s / %s", (a, b, id) => {
  expect(pair(a, b)).toEqual([]);
  expect(pair(a, b, true)).toMatchObject([{ id, message: expect.stringContaining("inferred") }]);
});
it("keeps cross-file evidence for a new version check across line moves and changed scopes", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Use Node 20.");
  write(root, "CLAUDE.md", "Use Node 22.");
  const run = () =>
    analyze(root, { conflicts: true, changed: new Set(["AGENTS.md"]) }).report.findings.filter((f) => f.id === "CON02");
  expect(run()).toHaveLength(1);
  writeBaseline(root, run());
  write(root, "AGENTS.md", "\nUse Node 20.");
  expect(run()).toEqual([]);
});
it("uses the current Devin global rule and Gemini custom context without reading local overrides", () => {
  const root = tempRepo();
  write(root, ".gemini/settings.json", '{"context":{"fileName":"TEAM.md"}}');
  write(root, "TEAM.md", "Use Python 3.11.");
  write(root, ".windsurf/global_rules.md", "Use Python 3.10.");
  write(root, ".devin/global_rules.md", "Use Python 3.11.");
  write(root, "AGENTS.local.md", "Use Python 3.9.");
  const run = () => conflicts(scanRepo(root), ["gemini", "windsurf"], []);
  expect(run()).toEqual([]);
  write(root, ".devin/global_rules.md", "Use Python 3.12.");
  expect(run()).toMatchObject([{ id: "CON02", message: expect.stringContaining("TEAM.md") }]);
});
