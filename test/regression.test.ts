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

describe("real-repo false positives", () => {
  it("does not treat a scaffold template AGENTS.md as a nested project file (remix, crewAI, twenty)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    write(root, "template/AGENTS.md", "# %%APP%% Agent Guide\n");
    write(root, "lib/cli/templates/flow/AGENTS.md", "# Template rules\n");
    expect(ids(root)).not.toContain("INS04");
    expect(ids(root)).not.toContain("INS07");
  });

  it("does not treat AGENTS.md inside a skill directory as project instructions (cal.com)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    write(root, ".opencode/skill/react/AGENTS.md", "# React Best Practices\n");
    write(root, "agents/skills/react/AGENTS.md", "# React Best Practices\n");
    expect(ids(root)).not.toContain("INS04");
  });

  it("does not diagnose a vendored .repos checkout as this repository (t3code)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    write(root, ".repos/alchemy/AGENTS.md", "See @processes/AWS.md\n");
    skill(root, ".repos/alchemy/.agents/skills", "alchemy-domain");
    expect(ids(root)).not.toContain("INS06");
    expect(ids(root)).not.toContain("SKL01");
  });

  it("does not diagnose a nested git checkout", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "vendor-lib/.git", "gitdir: ../.git/modules/vendor-lib\n");
    write(root, "vendor-lib/AGENTS.md", "See @missing.md\n");
    expect(ids(root)).not.toContain("INS06");
  });

  it("reports a root AGENTS.md over the Codex budget on the root file (next.js, mcp servers)", () => {
    const root = repo();
    write(root, "AGENTS.md", `${"rule\n".repeat(8000)}`);
    write(root, "test/AGENTS.md", `${"nested\n".repeat(2000)}`);
    const finding = analyze(root).report.findings.find((item) => item.id === "INS07");
    expect(finding?.file).toBe("AGENTS.md");
  });

  it("reports one broken import once even when the path is repeated (t3code alchemy)", () => {
    const root = repo();
    write(root, "AGENTS.md", "See @processes/AWS.md\nKeep @processes/AWS.md updated.\nAlso @processes/AWS.md.\n");
    const broken = analyze(root).report.findings.filter((item) => item.id === "INS06");
    expect(broken).toHaveLength(1);
  });

  it("treats a tool skill symlink to the published skills/ catalog as product skills (agent-skills)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    skill(root, "skills", "using-agent-skills");
    fs.mkdirSync(path.join(root, ".opencode"), { recursive: true });
    symlink(root, ".opencode/skills", "../skills");
    const report = analyze(root).report;
    expect(report.findings.map((finding) => finding.id)).not.toContain("SKL05");
    expect(report.agents.opencode?.skills).toBe("–");
  });

  it("does not propose a root .claude/skills link for nested .agents/skills only (litellm)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    skill(root, "pkg/.agents/skills", "rust-error");
    const finding = analyze(root).report.findings.find((item) => item.id === "SKL01");
    expect(finding?.fix?.kind).toBe("manual");
  });

  it("does not call a skill invisible when the other agent already loads that name (nx)", () => {
    const root = repo();
    skill(root, ".agents/skills", "deslop", "Agents copy.\n");
    skill(root, ".claude/skills", "deslop", "Claude copy.\n");
    skill(root, ".claude/skills", "triage", "Only Claude has this.\n");
    const found = analyze(root).report.findings;
    expect(found.map((item) => item.id)).not.toContain("SKL01");
    const skl02 = found.find((item) => item.id === "SKL02");
    expect(skl02?.message).toContain("triage");
    expect(skl02?.message).not.toContain("deslop");
    expect(found.map((item) => item.id)).toContain("SKL04");
  });

  it("collapses duplicate skill names in the Claude visibility message (vscode)", () => {
    const root = repo();
    skill(root, ".agents/skills", "launch");
    skill(root, "extensions/copilot/.agents/skills", "launch", "Different launch skill\n");
    const finding = analyze(root).report.findings.find((item) => item.id === "SKL01");
    expect(finding?.message.match(/launch/g)?.length).toBe(1);
  });
});

describe("missed real problems", () => {
  it("warns when the root has CLAUDE.md and no AGENTS.md (react, deno)", () => {
    const root = repo();
    write(root, "CLAUDE.md", "# React\n\n- Always run the compiler tests.\n");
    expect(ids(root)).toContain("INS08");
  });

  it("does not treat the word intentionally as an agent-specific exception (deno)", () => {
    const root = repo();
    write(root, "CLAUDE.md", "# Deno\n\nDelete `.out` files if output format changed intentionally.\n");
    expect(ids(root)).toContain("INS08");
  });

  it("warns when the only root instruction file is Copilot instructions (django, vite)", () => {
    const root = repo();
    write(root, ".github/copilot-instructions.md", "Run the tests before opening a pull request.\n");
    expect(ids(root)).toContain("INS10");
  });

  it("warns when the root has only GEMINI.md (gemini-cli)", () => {
    const root = repo();
    write(root, "GEMINI.md", "# Gemini CLI\n\n- Run the unit tests.\n");
    expect(ids(root)).toContain("INS09");
  });

  it("follows a .cursor/rules symlink and flags plain markdown rules (cal.com)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    write(root, "agents/rules/ci.md", "---\ntitle: CI\n---\n\nRun the type check first.\n");
    write(root, "agents/rules/README.md", "# Rules\n");
    symlink(root, ".cursor/rules", "../agents/rules");
    const finding = analyze(root).report.findings.find((item) => item.id === "RUL02");
    expect(finding?.message).toContain("1 plain .md file");
  });

  it("does not treat a Codex config with no mcp_servers as MCP drift (posthog)", () => {
    const root = repo();
    write(root, ".mcp.json", JSON.stringify({ mcpServers: { trunk: { url: "https://mcp.example/mcp" } } }));
    write(root, ".codex/config.toml", 'developer_instructions = "Run from the repo root."\n');
    expect(ids(root)).not.toContain("MCP01");
  });

  it("does not double-report skills that Claude already loads through a sibling symlink (cal.com, zod)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    skill(root, "agents/skills", "calcom-api");
    fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
    fs.mkdirSync(path.join(root, ".cursor"), { recursive: true });
    symlink(root, ".claude/skills", "../agents/skills");
    symlink(root, ".cursor/skills", "../agents/skills");
    const found = ids(root);
    expect(found).toContain("SKL02");
    expect(found).not.toContain("SKL05");
  });

  it("warns when skills live only in .github/skills (vscode)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    skill(root, ".github/skills", "unit-tests");
    const finding = analyze(root).report.findings.find((item) => item.id === "SKL05");
    expect(finding?.agents_affected).toContain("claude");
    expect(finding?.agents_affected).toContain("codex");
    expect(finding?.message).toContain("unit-tests");
  });

  it("warns when the only skill directory is .opencode/skills", () => {
    const root = repo();
    skill(root, ".opencode/skills", "local-explorer");
    expect(ids(root)).toContain("SKL05");
  });
});

describe("cursor, copilot, windsurf, and claude rules", () => {
  it("warns on legacy .cursorrules", () => {
    const root = repo();
    write(root, ".cursorrules", "Be terse.\n");
    expect(ids(root)).toContain("RUL01");
  });

  it("warns that a plain .md file in .cursor/rules is ignored by the Agents Window", () => {
    const root = repo();
    write(root, ".cursor/rules/api.md", "Use named exports.\n");
    expect(ids(root)).toContain("RUL02");
  });

  it("warns when always-on Cursor rules exist and there is no AGENTS.md", () => {
    const root = repo();
    write(root, ".cursor/rules/cloud.mdc", "---\nalwaysApply: true\n---\n\nUse the cloud setup.\n");
    expect(ids(root)).toContain("RUL03");
  });

  it("does not warn about always-on Cursor rules when AGENTS.md is the shared file", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    write(root, ".cursor/rules/cloud.mdc", "---\nalwaysApply: true\n---\n\nCursor Cloud only.\n");
    expect(ids(root)).not.toContain("RUL03");
  });

  it("warns when a Copilot path instruction has no applyTo", () => {
    const root = repo();
    write(root, ".github/instructions/tests.instructions.md", "Cover the public API.\n");
    expect(ids(root)).toContain("COP01");
  });

  it("notes Copilot path instructions that other agents do not load", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    write(
      root,
      ".github/instructions/tests.instructions.md",
      '---\napplyTo: "**/*.ts"\n---\n\nCover the public API.\n',
    );
    expect(ids(root)).toContain("COP02");
    expect(ids(root)).not.toContain("COP01");
  });

  it("warns on Windsurf rule files", () => {
    const root = repo();
    write(root, ".windsurfrules", "Prefer small diffs.\n");
    expect(ids(root)).toContain("WIN01");
  });

  it("notes always-on Claude rules", () => {
    const root = repo();
    write(root, ".claude/rules/testing.md", "Always run the unit tests.\n");
    expect(ids(root)).toContain("CLR01");
  });
});

describe("fix, paths, and help", () => {
  it("applies a skill symlink once and stays quiet on the second run", async () => {
    const root = repo();
    skill(root, ".agents/skills", "deploy");
    const first = await main([root, "--fix", "--yes"]);
    expect(first).toBe(0);
    expect(fs.lstatSync(path.join(root, ".claude/skills")).isSymbolicLink()).toBe(true);
    const second = await main([root, "--fix", "--yes"]);
    expect(second).toBe(0);
    expect(analyze(root).report.findings.map((finding) => finding.id)).not.toContain("SKL01");
  });

  it("normalizes a Windows-style relative path on POSIX", () => {
    expect(normalizeUserPath("packages\\cli")).toBe("packages/cli");
    expect(normalizeUserPath("packages/cli")).toBe("packages/cli");
  });

  it("explains which files a directory loads", async () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    const chunks: string[] = [];
    const writeOut = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string | Uint8Array) => {
      chunks.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;
    try {
      const code = await main(["explain", ".", root]);
      expect(code).toBe(0);
      expect(chunks.join("")).toContain("AGENTS.md");
    } finally {
      process.stdout.write = writeOut;
    }
  });

  it("prints the version", async () => {
    const chunks: string[] = [];
    const writeOut = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string | Uint8Array) => {
      chunks.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;
    try {
      expect(await main(["--version"])).toBe(0);
      expect(chunks.join("")).toContain(VERSION);
    } finally {
      process.stdout.write = writeOut;
    }
  });

  it("prints help with agents, exit codes, and --no-color", async () => {
    const chunks: string[] = [];
    const writeOut = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string | Uint8Array) => {
      chunks.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;
    try {
      const code = await main(["--help"]);
      expect(code).toBe(0);
      const text = chunks.join("");
      expect(text).toContain("windsurf");
      expect(text).toContain("Exit codes:");
      expect(text).toContain("--no-color");
      expect(text).toContain("Windows or POSIX");
    } finally {
      process.stdout.write = writeOut;
    }
  });
});
