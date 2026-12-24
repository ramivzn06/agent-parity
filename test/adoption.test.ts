import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { main } from "../src/cli.js";
import { check, explain } from "../src/index.js";
import { analyze, formatJson, formatSarif } from "../src/report.js";
import { formatGithub, formatJunit, formatMarkdown } from "../src/reporters.js";
import { checkSkillSpec } from "../src/skillspec.js";
import { scanRepo } from "../src/scan.js";
import { explainPath } from "../src/why.js";
import { skill, tempRepo, write } from "./helpers.js";

const dirs: string[] = [];

function repo(): string {
  const dir = tempRepo();
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

async function capture(argv: string[]): Promise<{ code: number; out: string; err: string }> {
  const out: string[] = [];
  const err: string[] = [];
  const writeOut = process.stdout.write.bind(process.stdout);
  const writeErr = process.stderr.write.bind(process.stderr);
  process.stdout.write = ((chunk: string | Uint8Array) => {
    out.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: string | Uint8Array) => {
    err.push(String(chunk));
    return true;
  }) as typeof process.stderr.write;
  try {
    const code = await main(argv);
    return { code, out: out.join(""), err: err.join("") };
  } finally {
    process.stdout.write = writeOut;
    process.stderr.write = writeErr;
  }
}

describe("why", () => {
  it("says Claude Code does not load AGENTS.md when CLAUDE.md exists", () => {
    const root = repo();
    write(root, "CLAUDE.md", "Claude only.\n");
    write(root, "AGENTS.md", "Shared.\n");
    const answers = explainPath(root, "AGENTS.md", ["claude"]);
    expect(answers[0]?.loaded).toBe(false);
    expect(answers[0]?.docs).toContain("code.claude.com/docs/en/memory");
    expect(answers[0]?.fix).toMatch(/@AGENTS\.md|symlink/);
  });

  it("prints the why command", async () => {
    const root = repo();
    write(root, "CLAUDE.md", "Claude only.\n");
    const result = await capture(["why", "CLAUDE.md", root, "--agent", "claude"]);
    expect(result.code).toBe(0);
    expect(result.out).toContain("loaded");
    expect(result.out).toContain("docs:");
  });
});

describe("rules and reporters", () => {
  it("prints a rule page and includes helpUri in JSON and SARIF", async () => {
    const listed = await capture(["rules", "INS02"]);
    expect(listed.code).toBe(0);
    expect(listed.out).toContain("Date verified");
    expect(listed.out).toContain("https://code.claude.com/docs/en/memory");

    const root = repo();
    write(root, "CLAUDE.md", "See AGENTS.md for the rest.\n");
    write(root, "AGENTS.md", "Shared instructions that differ.\n");
    const { report } = analyze(root);
    const json = JSON.parse(formatJson(report)) as { schemaVersion: number; findings: { helpUri?: string }[] };
    expect(json.schemaVersion).toBe(1);
    expect(json.findings.some((finding) => finding.helpUri?.includes("/docs/rules/"))).toBe(true);
    const sarif = JSON.parse(formatSarif(report)) as { runs: { tool: { driver: { rules: { helpUri: string }[] } } }[] };
    expect(sarif.runs[0]?.tool.driver.rules.some((rule) => rule.helpUri.includes("/docs/rules/INS01.md"))).toBe(true);
    expect(formatGithub(report)).toContain("::");
    expect(formatJunit(report)).toContain("<testsuite");
    expect(formatMarkdown(report)).toContain("agent-parity");
  });
});

describe("skill spec and extensions", () => {
  it("flags a skill whose name does not match the folder", () => {
    const root = repo();
    write(root, ".agents/skills/deploy/SKILL.md", "---\nname: other\ndescription: Deploy the app.\n---\n\nDo it.\n");
    const findings = checkSkillSpec(scanRepo(root));
    expect(findings.some((finding) => finding.id === "SKL08")).toBe(true);
  });

  it("flags a vendor-only skill field", () => {
    const root = repo();
    write(
      root,
      ".claude/skills/review/SKILL.md",
      "---\nname: review\ndescription: Review a change.\ndisable-model-invocation: true\n---\n\nReview.\n",
    );
    const findings = checkSkillSpec(scanRepo(root));
    expect(findings.some((finding) => finding.id === "SKL09")).toBe(true);
  });

  it("reports a Claude-only command as EXT01", () => {
    const root = repo();
    write(root, "AGENTS.md", "Shared.\n");
    write(root, ".claude/commands/ship.md", "Ship the change.\n");
    const { report } = analyze(root);
    expect(report.findings.some((finding) => finding.id === "EXT01")).toBe(true);
  });
});

describe("adoption", () => {
  it("hides baseline findings and honors an inline suppression", () => {
    const root = repo();
    write(root, "CLAUDE.md", "See AGENTS.md.\n");
    write(root, "AGENTS.md", "Different shared text.\n");
    const first = analyze(root).report.findings;
    expect(first.length).toBeGreaterThan(0);
    fs.writeFileSync(
      path.join(root, ".agent-parity-baseline.json"),
      JSON.stringify({
        schemaVersion: 1,
        findings: first.map((finding) => ({ id: finding.id, file: finding.file, message: finding.message })),
      }),
    );
    expect(analyze(root).report.findings).toHaveLength(0);

    const suppressed = repo();
    write(suppressed, "CLAUDE.md", "<!-- agent-parity-disable INS02 -->\nSee AGENTS.md.\n");
    write(suppressed, "AGENTS.md", "Different shared text.\n");
    expect(analyze(suppressed).report.findings.some((finding) => finding.id === "INS02")).toBe(false);
  });

  it("adds Cline when .clinerules is present and stays off the default table otherwise", () => {
    const plain = repo();
    write(plain, "AGENTS.md", "Shared.\n");
    expect(Object.keys(analyze(plain).report.agents)).not.toContain("cline");

    const withCline = repo();
    write(withCline, "AGENTS.md", "Shared.\n");
    write(withCline, ".clinerules/coding.md", "Use TypeScript.\n");
    expect(Object.keys(analyze(withCline).report.agents)).toContain("cline");
  });

  it("exports check and explain", () => {
    const root = repo();
    write(root, "AGENTS.md", "Shared.\n");
    skill(root, ".agents/skills", "demo");
    expect(check(root).root).toBe(root);
    expect(explain(root, "AGENTS.md", ["codex"])[0]?.loaded).toBe(true);
  });
});
