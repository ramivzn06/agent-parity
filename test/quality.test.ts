import { VERSION } from "../src/version.js";
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { main } from "../src/cli.js";
import { normalizeUserPath } from "../src/fsutil.js";
import { analyze } from "../src/report.js";
import { skill, symlink, tempRepo, write } from "./helpers.js";

const dirs: string[] = [];

function repo(): string {
  const dir = tempRepo();
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function ids(root: string): string[] {
  return analyze(root).report.findings.map((finding) => finding.id);
}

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

describe("quality pass: loading rules", () => {
  it("treats CLAUDE.local.md as a Claude file that hides AGENTS.md", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    write(root, "CLAUDE.local.md", "local notes\n");
    const report = analyze(root).report;
    expect(report.agents.claude?.instructions).toContain("CLAUDE.local.md");
    expect(report.agents.claude?.instructions).not.toContain("AGENTS.md");
    expect(ids(root)).toContain("LOC01");
  });

  it("shows .claude/AGENTS.md to Claude Code when no CLAUDE.md exists", () => {
    const root = repo();
    write(root, ".claude/AGENTS.md", "# From .claude\n");
    const report = analyze(root).report;
    expect(report.agents.claude?.instructions).toContain(".claude/AGENTS.md");
    expect(report.agents.codex?.instructions).toBe("✗ none");
  });

  it("shows AGENT.md to Windsurf", () => {
    const root = repo();
    write(root, "AGENT.md", "# Agent rules\n");
    expect(analyze(root).report.agents.windsurf?.instructions).toContain("AGENT.md");
  });

  it("lets Codex prefer AGENTS.override.md and skip an empty AGENTS.md", () => {
    const root = repo();
    write(root, "AGENTS.md", "\n");
    write(root, "pkg/AGENTS.md", "# ignored\n");
    write(root, "pkg/AGENTS.override.md", "# Override wins\n");
    const report = analyze(root).report;
    expect(report.agents.codex?.instructions).toBe("✗ none");
    expect(ids(root)).not.toContain("INS07");
  });

  it("counts a nested override in the Codex budget chain", () => {
    const root = repo();
    write(root, "AGENTS.md", `${"root\n".repeat(4000)}`);
    write(root, "pkg/AGENTS.override.md", `${"override\n".repeat(4000)}`);
    const finding = analyze(root).report.findings.find((item) => item.id === "INS07");
    expect(finding).toBeTruthy();
  });
});

describe("quality pass: missed findings and false labels", () => {
  it("warns when identical CLAUDE.md and AGENTS.md copies are not linked", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Rules\n\n- Always run tests.\n");
    write(root, "CLAUDE.md", "# Rules\n\n- Always run tests.\n");
    const finding = analyze(root).report.findings.find((item) => item.id === "INS03");
    expect(finding?.severity).toBe("warn");
    expect(finding?.message).toMatch(/identical/);
    expect(finding?.fix?.kind).toBe("import");
  });

  it("does not call an unreadable instruction file a broken symlink", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    fs.chmodSync(path.join(root, "AGENTS.md"), 0);
    try {
      const finding = analyze(root).report.findings.find((item) => item.id === "INS06");
      expect(finding?.message).toMatch(/could not be read/);
      expect(finding?.message).not.toMatch(/broken symlink/);
    } finally {
      fs.chmodSync(path.join(root, "AGENTS.md"), 0o644);
    }
  });

  it("flags a broken GEMINI.md symlink", () => {
    const root = repo();
    symlink(root, "GEMINI.md", "missing.md");
    const finding = analyze(root).report.findings.find((item) => item.id === "INS06");
    expect(finding?.file).toBe("GEMINI.md");
    expect(finding?.agents_affected).toEqual(["gemini"]);
  });

  it("discovers a skill nested under a grouping directory", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    skill(root, ".agents/skills/group", "deploy");
    const report = analyze(root).report;
    expect(report.agents.codex?.skills).toBe("1/1");
    expect(report.agents.claude?.skills).toBe("0/1");
    const finding = report.findings.find((item) => item.id === "SKL01");
    expect(finding?.fix?.kind).toBe("manual");
  });
});

describe("quality pass: CLI robustness and output", () => {
  it("exits 2 with a clear error when the config file is invalid JSON", async () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    write(root, "agent-parity.config.json", "{not json");
    const result = await capture([root, "--fail-on", "none"]);
    expect(result.code).toBe(2);
    expect(result.err).toMatch(/Could not parse agent-parity.config.json/);
  });

  it("rejects an unknown --agents value", async () => {
    const result = await capture(["--agents", "claude,nope"]);
    expect(result.code).toBe(2);
    expect(result.err).toMatch(/Unknown --agents value nope/);
  });

  it("rewrites a mixed Windows path on POSIX when the rewritten path exists", () => {
    const root = repo();
    write(root, "packages/cli/AGENTS.md", "# CLI\n");
    const mixed = `${root}/packages\\cli`;
    expect(normalizeUserPath(mixed)).toBe(`${root}/packages/cli`);
  });

  it("includes summary, root, and fix hints in JSON", async () => {
    const root = repo();
    skill(root, ".agents/skills", "add-op");
    const result = await capture([root, "--json", "--fail-on", "none"]);
    expect(result.code).toBe(0);
    const parsed = JSON.parse(result.out) as {
      version: string;
      root: string;
      summary: { errors: number };
      findings: { id: string; fix?: { hint?: string; path?: string; target?: string } }[];
    };
    expect(parsed.version).toBe(VERSION);
    expect(parsed.root).toBe(root);
    expect(parsed.summary.errors).toBeGreaterThan(0);
    const finding = parsed.findings.find((item) => item.id === "SKL01");
    expect(finding?.fix?.path).toBe(".claude/skills");
    expect(finding?.fix?.target).toBe("../.agents/skills");
  });

  it("prints an actionable manual fix instead of the word manual", async () => {
    const root = repo();
    write(root, "CLAUDE.md", "# Claude\n\n- Always use pnpm.\n");
    write(root, "AGENTS.md", "# Agents\n\n- Never skip the linter.\n");
    const result = await capture([root, "--fail-on", "none", "--no-color"]);
    expect(result.out).toContain("fix: link CLAUDE.md to AGENTS.md");
    expect(result.out).toMatch(/info/);
  });

  it("scans an empty non-git directory without crashing", async () => {
    const root = repo();
    const result = await capture([root, "--fail-on", "none", "--no-color"]);
    expect(result.code).toBe(0);
    expect(result.out).toContain("No parity findings.");
  });
});
