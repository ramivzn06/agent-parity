import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { handleMcpMessage } from "../src/mcp-server.js";
import { analyze } from "../src/report.js";
import { maskSecret } from "../src/secrets.js";
import { explainReport } from "../src/explain.js";
import { tempRepo, write } from "./helpers.js";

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

describe("MCP03 and MCP04", () => {
  it("flags a hardcoded token and masks it", () => {
    const root = repo();
    write(
      root,
      ".mcp.json",
      JSON.stringify({
        mcpServers: {
          github: { command: "npx", env: { GITHUB_TOKEN: "ghp_abcdefghijklmnopqrstuvwxyz1234" } },
        },
      }),
    );
    const report = analyze(root).report;
    const finding = report.findings.find((item) => item.id === "MCP03");
    expect(finding).toBeTruthy();
    expect(finding?.message).not.toContain("ghp_abcdefghijklmnopqrstuvwxyz1234");
    expect(finding?.message).toContain(maskSecret("ghp_abcdefghijklmnopqrstuvwxyz1234"));
  });

  it("skips env placeholders", () => {
    const root = repo();
    write(
      root,
      ".mcp.json",
      JSON.stringify({
        mcpServers: { docs: { command: "npx", env: { API_KEY: "${API_KEY}" } } },
      }),
    );
    expect(ids(root)).not.toContain("MCP03");
  });

  it("warns when OpenCode uses ${VAR} instead of {env:VAR}", () => {
    const root = repo();
    write(
      root,
      "opencode.json",
      JSON.stringify({
        mcp: { servers: { docs: { type: "local", command: ["npx"], environment: { API_KEY: "${API_KEY}" } } } },
      }),
    );
    expect(ids(root)).toContain("MCP04");
  });

  it("accepts Claude ${VAR} interpolation", () => {
    const root = repo();
    write(
      root,
      ".mcp.json",
      JSON.stringify({
        mcpServers: { docs: { command: "npx", env: { API_KEY: "${API_KEY}" } } },
      }),
    );
    expect(ids(root)).not.toContain("MCP04");
  });
});

describe("INS11 and INS12", () => {
  it("warns about a missing backticked path and a missing script", () => {
    const root = repo();
    write(root, "package.json", JSON.stringify({ scripts: { test: "vitest" } }));
    write(root, "docs/keep.md", "ok\n");
    write(root, "AGENTS.md", "Read `docs/missing.md` and run `npm run lint`.\n");
    const finding = analyze(root).report.findings.find((item) => item.id === "INS11");
    expect(finding?.message).toContain("docs/missing.md");
    expect(finding?.message).toContain("lint");
  });

  it("skips globs, urls, and example fences", () => {
    const root = repo();
    write(
      root,
      "AGENTS.md",
      "See `https://example.com/a.md` and `src/**/*.ts`.\n\n```md\nExample: `docs/example-only.md`\n```\n",
    );
    expect(ids(root)).not.toContain("INS11");
  });

  it("warns when instruction context exceeds the token budget", () => {
    const root = repo();
    write(root, "AGENTS.md", `${"word ".repeat(9000)}\n`);
    const findings = analyze(root, { instructionTokenBudget: 100 }).report.findings;
    expect(findings.filter((item) => item.id === "INS12" && item.message.includes("token budget"))).toHaveLength(1);
  });

  it("names the Codex file that is truncated", () => {
    const root = repo();
    write(root, "AGENTS.md", `${"a".repeat(2000)}\n`);
    write(root, ".codex/config.toml", "project_doc_max_bytes = 100\n");
    const finding = analyze(root).report.findings.find(
      (item) => item.id === "INS12" && item.agents_affected.includes("codex") && item.message.includes("truncates"),
    );
    expect(finding?.message).toMatch(/truncates AGENTS\.md by \d+ bytes/);
  });
});

describe("IGN01 and IGN02", () => {
  it("warns when only Cursor has an ignore file", () => {
    const root = repo();
    write(root, ".cursorignore", ".env\n");
    expect(ids(root)).toContain("IGN01");
  });

  it("warns when a sensitive pattern is missing from another ignore file", () => {
    const root = repo();
    write(root, ".cursorignore", ".env*\n*.pem\n");
    write(root, ".geminiignore", "dist/\n");
    expect(ids(root)).toContain("IGN02");
  });

  it("shows ignore coverage in explain", () => {
    const root = repo();
    write(root, ".cursorignore", ".env\n");
    const cursor = explainReport(root, ".").agents.find((agent) => agent.id === "cursor");
    expect(cursor?.ignore).toContain(".cursorignore");
  });
});

describe("mcp server", () => {
  it("lists read-only tools and returns structured parity JSON", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    const listed = handleMcpMessage({ jsonrpc: "2.0", id: 1, method: "tools/list" }, root) as {
      result: { tools: { name: string }[] };
    };
    expect(listed.result.tools.map((tool) => tool.name)).toEqual(["check_parity", "explain_context", "preview_fix"]);
    const called = handleMcpMessage(
      { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "check_parity", arguments: { path: root } } },
      root,
    ) as { result: { structuredContent: { score: number }; content: { text: string }[] } };
    expect(called.result.structuredContent.score).toBeGreaterThan(0);
    expect(called.result.content[0]?.text).toContain("Score");
    expect(fs.existsSync(path.join(root, "CLAUDE.md"))).toBe(false);
  });
});
