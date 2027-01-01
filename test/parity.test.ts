import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { main } from "../src/cli.js";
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

describe("instruction links", () => {
  it("treats @AGENTS.md imports as parity", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Rules\n\n- Always run tests.\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    expect(ids(root)).not.toContain("INS01");
    expect(ids(root)).not.toContain("INS02");
  });

  it("treats a CLAUDE.md symlink to AGENTS.md as parity", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Rules\n\n- Always run tests.\n");
    symlink(root, "CLAUDE.md", "AGENTS.md");
    expect(ids(root).filter((id) => id.startsWith("INS"))).toEqual([]);
  });

  it("flags a prose pointer without @ (MUI / PowerToys)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Codebase\n\n- Always use the public API.\n- Never commit secrets.\n");
    write(root, "CLAUDE.md", "See AGENTS.md for codebase documentation.\n");
    expect(ids(root)).toContain("INS02");
  });

  it("does not call a CLAUDE.md symlink a link to AGENTS.md when it points elsewhere (PowerToys)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Full rules\n\n- Always run the fuzzer.\n");
    write(root, ".github/copilot-instructions.md", "For complete details, see AGENTS.md.\n");
    fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
    symlink(root, ".claude/CLAUDE.md", "../.github/copilot-instructions.md");
    const report = analyze(root).report;
    expect(report.findings.some((finding) => finding.id === "INS02")).toBe(true);
    expect(report.agents.claude?.instructions).not.toBe("✓ (link)");
  });

  it("flags divergent instruction files and lists one-sided rules", () => {
    const root = repo();
    write(root, "CLAUDE.md", "# Claude\n\n- Always use pnpm.\n");
    write(root, "AGENTS.md", "# Agents\n\n- Never skip the linter.\n- Must run unit tests.\n");
    const finding = analyze(root).report.findings.find((item) => item.id === "INS01");
    expect(finding?.severity).toBe("error");
    expect(finding?.message).toMatch(/never skip the linter|must run unit tests|always use pnpm/);
  });

  it("warns on near-copies that are not linked (firecrawl)", () => {
    const root = repo();
    const shared = Array.from({ length: 20 }, (_, i) => `- Always keep rule ${i} in sync.`).join("\n");
    write(root, "AGENTS.md", `# Guide\n\n${shared}\n`);
    write(root, "CLAUDE.md", `# Guide\n\n${shared}\n- Never bypass knip failures.\n`);
    expect(ids(root)).toContain("INS03");
    expect(ids(root)).not.toContain("INS01");
  });

  it("does not flag intentional agent-specific differences (AI-Rig)", () => {
    const root = repo();
    write(root, "CLAUDE.md", "Preserve intentional agent-specific differences.\n\n- Always use the Claude plugin.\n");
    write(root, "AGENTS.md", "Shared notes.\n\n- Never edit generated clients.\n");
    expect(ids(root)).not.toContain("INS01");
  });

  it("flags a broken @ import", () => {
    const root = repo();
    write(root, "CLAUDE.md", "@docs/missing.md\n");
    const finding = analyze(root).report.findings.find((item) => item.id === "INS06");
    expect(finding?.line).toBe(1);
  });

  it("does not treat a scoped package name as a broken import", () => {
    const root = repo();
    write(root, "AGENTS.md", "# @n8n/design-system\n\n- Must add stories.\n");
    expect(ids(root)).not.toContain("INS06");
  });
});

describe("nested instructions", () => {
  it("warns when a nested AGENTS.md is hidden by a CLAUDE.md above (n8n)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    write(root, "packages/cli/AGENTS.md", "# CLI package rules\n\n- Always run package tests.\n");
    expect(ids(root)).toContain("INS04");
  });

  it("warns when a nested CLAUDE.md has no AGENTS.md (n8n)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    write(root, "packages/cli/CLAUDE.md", "# Claude-only package notes\n");
    const finding = analyze(root).report.findings.find((item) => item.id === "INS05");
    expect(finding?.agents_affected).toEqual(["codex", "cursor"]);
  });

  it("does not warn about nested AGENTS.md when nothing above is a CLAUDE.md", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "packages/cli/AGENTS.md", "# CLI\n");
    expect(ids(root)).not.toContain("INS04");
  });

  it("still warns for a source directory named skills (n8n)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    write(root, "packages/cli/src/modules/skills/AGENTS.md", "# Module rules\n");
    expect(ids(root)).toContain("INS04");
  });

  it("does not treat .agents/skills/AGENTS.md as a project instruction file", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    write(root, ".agents/skills/AGENTS.md", "# Not a Claude instruction file\n");
    expect(ids(root)).not.toContain("INS04");
  });
});

describe("skills", () => {
  it("flags .agents/skills with no Claude bridge (OrangeHRM, onnx)", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Root\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n");
    skill(root, ".agents/skills", "add-op");
    skill(root, ".agents/skills", "onnxtxt");
    const finding = analyze(root).report.findings.find((item) => item.id === "SKL01");
    expect(finding?.severity).toBe("error");
    expect(analyze(root).report.agents.claude?.skills).toBe("0/2");
    expect(analyze(root).report.agents.codex?.skills).toBe("2/2");
  });

  it("accepts a .claude/skills symlink to .agents/skills", () => {
    const root = repo();
    skill(root, ".agents/skills", "deploy");
    fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
    symlink(root, ".claude/skills", "../.agents/skills");
    expect(ids(root)).not.toContain("SKL01");
    expect(analyze(root).report.agents.claude?.skills).toBe("1/1");
  });

  it("counts Claude plugin skills as visible to Claude (n8n)", () => {
    const root = repo();
    skill(root, ".agents/skills", "workflow");
    skill(root, ".claude/plugins/n8n/skills", "workflow");
    // Same name, different directories and content still count as visible by realpath only
    // when the plugin copy is a separate tree. Bridge by matching realpath via symlink instead.
    fs.rmSync(path.join(root, ".claude/plugins/n8n/skills/workflow"), { recursive: true });
    symlink(root, ".claude/plugins/n8n/skills/workflow", "../../../../.agents/skills/workflow");
    expect(ids(root)).not.toContain("SKL01");
  });

  it("warns when skills exist only under .claude/skills (fabro)", () => {
    const root = repo();
    skill(root, ".claude/skills", "release");
    const finding = analyze(root).report.findings.find((item) => item.id === "SKL02");
    expect(finding?.agents_affected).toContain("codex");
    expect(finding?.agents_affected).not.toContain("cursor");
    expect(finding?.fix?.kind).toBe("symlink");
  });

  it("does not propose hiding .agents/skills behind a plugin-only Claude skill (n8n)", () => {
    const root = repo();
    skill(root, ".agents/skills", "workflow");
    skill(root, ".claude/plugins/n8n/skills", "setup-mcps");
    fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
    symlink(root, ".claude/skills", "../.agents/skills");
    const finding = analyze(root).report.findings.find((item) => item.id === "SKL02");
    expect(finding?.message).toContain("setup-mcps");
    expect(finding?.fix?.kind).toBe("manual");
  });

  it("warns on uncited nonstandard skill dirs and stays quiet when instructions cite them", () => {
    const hidden = repo();
    skill(hidden, ".agent/skills", "planner");
    expect(ids(hidden)).toContain("SKL03");

    const cited = repo();
    skill(cited, ".ai/skills", "review");
    write(cited, "AGENTS.md", "Load skills from .ai/skills/review when reviewing.\n");
    expect(ids(cited)).not.toContain("SKL03");
  });

  it("ignores published product skills in the repository root skills/ directory", () => {
    const root = repo();
    skill(root, "skills", "firecrawl-scrape");
    expect(ids(root)).toEqual([]);
  });

  it("reports the same skill name with different content", () => {
    const root = repo();
    skill(root, ".claude/skills", "review", "Claude entrypoint\n");
    skill(root, ".agents/skills", "review", "Shared review skill\n");
    expect(ids(root)).toContain("SKL04");
  });
});

describe("mcp, size, local files", () => {
  it("warns when two client MCP configs list different servers", () => {
    const root = repo();
    write(root, ".mcp.json", JSON.stringify({ mcpServers: { openspace: { command: "openspace" } } }));
    write(root, ".codex/config.toml", '[mcp_servers.openaiDeveloperDocs]\ncommand = "docs"\n');
    write(
      root,
      "opencode.jsonc",
      '{\n  // v1 flat map\n  "mcp": {\n    "openspace": { "type": "local", "command": ["openspace"] },\n  },\n}\n',
    );
    expect(ids(root)).toContain("MCP01");
  });

  it("does not flag a repository that only configures one MCP client", () => {
    const root = repo();
    write(root, ".mcp.json", JSON.stringify({ mcpServers: { supabase: { command: "supabase" } } }));
    expect(ids(root)).not.toContain("MCP01");
  });

  it("reads OpenCode v2 mcp.servers", () => {
    const root = repo();
    write(
      root,
      "opencode.json",
      JSON.stringify({ mcp: { servers: { docs: { type: "remote", url: "https://example.com/mcp" } } } }),
    );
    write(root, ".mcp.json", JSON.stringify({ mcpServers: { docs: { command: "docs" } } }));
    expect(ids(root)).not.toContain("MCP01");
  });

  it("warns when AGENTS.md exceeds Codex's 32 KiB budget", () => {
    const root = repo();
    write(root, "AGENTS.md", `${"rule\n".repeat(8000)}`);
    expect(Buffer.byteLength(fs.readFileSync(path.join(root, "AGENTS.md")))).toBeGreaterThan(32 * 1024);
    expect(ids(root)).toContain("INS07");
  });

  it("warns on committed local override files", () => {
    const root = repo();
    write(root, "CLAUDE.local.md", "my machine\n");
    write(root, ".claude/settings.local.json", "{}\n");
    expect(ids(root).filter((id) => id === "LOC01")).toHaveLength(2);
  });
});

describe("cli", () => {
  it("prints JSON and exits 1 on error", async () => {
    const root = repo();
    skill(root, ".agents/skills", "add-op");
    const chunks: string[] = [];
    const writeOut = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string | Uint8Array) => {
      chunks.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;
    try {
      const code = await main([root, "--json"]);
      expect(code).toBe(1);
      const parsed = JSON.parse(chunks.join("")) as { score: number; findings: { id: string }[] };
      expect(parsed.findings.some((finding) => finding.id === "SKL01")).toBe(true);
      expect(parsed.score).toBeLessThan(100);
    } finally {
      process.stdout.write = writeOut;
    }
  });

  it("prints SARIF with a help link and a start line", async () => {
    const root = repo();
    skill(root, ".agents/skills", "add-op");
    const chunks: string[] = [];
    const writeOut = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string | Uint8Array) => {
      chunks.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;
    try {
      const code = await main([root, "--sarif", "--fail-on", "none"]);
      expect(code).toBe(0);
      const sarif = JSON.parse(chunks.join("")) as {
        version: string;
        runs: {
          tool: { driver: { name: string; rules: { id: string; helpUri: string }[] } };
          results: { ruleId: string; locations: { physicalLocation: { region: { startLine: number } } }[] }[];
        }[];
      };
      expect(sarif.version).toBe("2.1.0");
      expect(sarif.runs[0]?.tool.driver.name).toBe("agent-parity");
      const rule = sarif.runs[0]?.tool.driver.rules.find((item) => item.id === "SKL01");
      expect(rule?.helpUri).toBe("https://github.com/ramivzn06/agent-parity/blob/main/docs/rules/SKL01.md");
      const result = sarif.runs[0]?.results.find((item) => item.ruleId === "SKL01");
      expect(result?.locations[0]?.physicalLocation.region.startLine).toBeGreaterThan(0);
    } finally {
      process.stdout.write = writeOut;
    }
  });

  it("shows a dry-run symlink diff without writing", async () => {
    const root = repo();
    skill(root, ".agents/skills", "add-op");
    const chunks: string[] = [];
    const writeOut = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string | Uint8Array) => {
      chunks.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;
    try {
      const code = await main([root, "--fix", "--dry-run"]);
      expect(code).toBe(0);
      expect(chunks.join("")).toContain(".claude/skills");
      expect(fs.existsSync(path.join(root, ".claude/skills"))).toBe(false);
    } finally {
      process.stdout.write = writeOut;
    }
  });
});

describe("Claude import targets", () => {
  it("resolves imports from the declaring file in init and fix", async () => {
    const { planInit } = await import("../src/init.js");
    const { applyFixes } = await import("../src/fix.js");
    const root = repo();
    const rel = ".claude/CLAUDE.md";
    write(root, "AGENTS.md", "Use pnpm.\n");
    write(root, rel, "See AGENTS.md\n");
    const plan = planInit(root, ["claude"]).find((op) => op.path === rel);
    expect(plan?.contents).toBe("@../AGENTS.md\n\nSee AGENTS.md\n");
    const findings = analyze(root).report.findings;
    expect(findings.find((f) => f.id === "INS02")?.fix?.diff).toContain("+@../AGENTS.md");
    await applyFixes(root, findings, true);
    expect(fs.readFileSync(path.join(root, rel), "utf8")).toBe(plan?.contents);
    expect(ids(root).filter((id) => id.startsWith("INS"))).toEqual([]);
    expect(planInit(root, ["claude"]).find((op) => op.path === rel)?.kind).toBe("skip");
  });

  it("rejects unrelated namesakes and more than four hops", () => {
    const root = repo();
    write(root, "AGENTS.md", "Use pnpm.\n");
    write(root, "docs/AGENTS.md", "Read docs.\n");
    write(root, "CLAUDE.md", "@docs/AGENTS.md\n");
    expect(ids(root)).toContain("INS01");
    write(root, "CLAUDE.md", "@a.md");
    write(root, "a.md", "@b.md");
    write(root, "b.md", "@c.md");
    write(root, "c.md", "@d.md");
    write(root, "d.md", "@AGENTS.md");
    expect(ids(root)).toContain("INS01");
    write(root, "c.md", "@AGENTS.md");
    expect(ids(root)).not.toContain("INS01");
  });
});

describe("why and discovery", () => {
  it("loads CLAUDE.local.md alongside project instructions", async () => {
    const { explainPath } = await import("../src/why.js");
    const root = repo();
    write(root, "CLAUDE.md", "Project");
    write(root, "CLAUDE.local.md", "Local");
    expect(explainPath(root, "CLAUDE.local.md", ["claude"])[0]?.loaded).toBe(true);
    expect(analyze(root).report.agents.claude?.instructions).toContain("CLAUDE.local.md");
  });

  it("does not mistake a configured Codex fallback for a selected file", async () => {
    const { explainPath } = await import("../src/why.js");
    const root = repo();
    write(root, ".codex/config.toml", 'project_doc_fallback_filenames = ["CLAUDE.md"]');
    const selected = () => explainPath(root, "CLAUDE.md", ["codex"])[0]?.loaded;
    expect(selected()).toBe(false);
    write(root, "CLAUDE.md", "");
    expect(selected()).toBe(false);
    write(root, "CLAUDE.md", "Fallback");
    expect(selected()).toBe(true);
    write(root, "AGENTS.md", "Shared");
    expect(selected()).toBe(false);
    write(root, "AGENTS.override.md", "Override");
    expect(selected()).toBe(false);
  });
});

describe("Claude migration safeguards", () => {
  it.each(["init", "fix"])("repairs a legacy broken import exactly once with %s", async (mode) => {
    const root = repo();
    const rel = ".claude/CLAUDE.md";
    write(root, "AGENTS.md", "Project\n");
    write(root, rel, "Intro\r\n@AGENTS.md\r\nEnd\r\n");
    const findings = analyze(root).report.findings.filter((f) => f.id === "INS06");
    expect(findings).toHaveLength(1);
    expect(findings[0]?.fix?.diff).toContain("-@AGENTS.md\n+@../AGENTS.md");
    const command = mode === "fix" ? [root, "--fix", "--yes"] : ["init", root, "--write", "--agents", "claude"];
    for (let i = 0; i < 2; i++) {
      expect(await main(command)).toBe(0);
      expect(fs.readFileSync(path.join(root, rel), "utf8")).toBe("Intro\r\n@../AGENTS.md\r\nEnd\r\n");
      expect(ids(root)).not.toContain("INS06");
    }
  });

  it("reports an unresolved import even when a valid one is present", async () => {
    const { planInit } = await import("../src/init.js");
    const root = repo();
    write(root, "AGENTS.md", "Project");
    write(root, ".claude/CLAUDE.md", "@../AGENTS.md\n@AGENTS.md\n");
    const op = planInit(root, ["claude"]).find((x) => x.path === ".claude/CLAUDE.md");
    expect(op?.kind).toBe("skip");
    expect(op?.detail).toContain("broken import");
  });

  it("uses the project directory when explaining .claude/CLAUDE.md", async () => {
    const { explainPath } = await import("../src/why.js");
    const root = repo();
    write(root, ".claude/CLAUDE.md", "Project");
    expect(explainPath(root, ".claude/CLAUDE.md", ["claude", "opencode"]).map((a) => a.loaded)).toEqual([true, false]);
    write(root, "CLAUDE.md", "Root");
    expect(explainPath(root, "CLAUDE.md", ["opencode"])[0]?.loaded).toBe(true);
  });

  it.each([".claude/CLAUDE.md", "CLAUDE.local.md"])("applies the Claude limit to %s", async (rel) => {
    const { explainPath } = await import("../src/why.js");
    const root = repo();
    const limit = 4 * 1024 * 1024;
    write(root, rel, "x".repeat(limit));
    expect(explainPath(root, rel, ["claude"])[0]?.loaded).toBe(true);
    write(root, rel, "x".repeat(limit + 1));
    expect(explainPath(root, rel, ["claude"])[0]?.loaded).toBe(false);
  });
});

it("does not copy a pending shared import into AGENTS.md", async () => {
  const { planInit, applyInit } = await import("../src/init.js");
  const root = repo();
  write(root, ".claude/CLAUDE.md", "@../AGENTS.md\n");
  applyInit(root, planInit(root, ["claude"]));
  expect(fs.readFileSync(path.join(root, "AGENTS.md"), "utf8")).not.toContain("@../AGENTS.md");
  expect(fs.readFileSync(path.join(root, ".claude/CLAUDE.md"), "utf8")).toBe("@../AGENTS.md\n");
  expect(ids(root)).not.toContain("INS06");
});
