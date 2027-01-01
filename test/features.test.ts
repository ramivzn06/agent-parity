import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { main } from "../src/cli.js";
import { explainReport } from "../src/explain.js";
import { planInit } from "../src/init.js";
import { publicMcpServer, tomlMcpDetails } from "../src/parse.js";
import { analyze, formatBadge } from "../src/report.js";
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

describe("mcp public fields", () => {
  it("drops env and headers from a public server record", () => {
    const server = publicMcpServer("docs", {
      command: "npx",
      args: ["-y", "docs"],
      env: { API_KEY: "secret-value" },
      headers: { Authorization: "Bearer secret-value" },
    });
    expect(server).toEqual({ name: "docs", command: "npx", args: ["-y", "docs"], url: null, type: null });
    expect(JSON.stringify(server)).not.toContain("secret-value");
  });

  it("reads Codex command and url without env", () => {
    const details = tomlMcpDetails(
      '[mcp_servers.docs]\ncommand = "npx"\nargs = ["-y", "docs"]\nenv = { API_KEY = "secret-value" }\n\n[mcp_servers.http]\nurl = "https://example.com/mcp"\n',
    );
    expect(details.map((item) => item.name)).toEqual(["docs", "http"]);
    expect(details[0]?.command).toBe("npx");
    expect(details[1]?.url).toBe("https://example.com/mcp");
    expect(JSON.stringify(details)).not.toContain("secret-value");
  });

  it("warns when the same server name uses a different command", () => {
    const root = repo();
    write(root, ".mcp.json", JSON.stringify({ mcpServers: { docs: { command: "npx", args: ["docs-a"] } } }));
    write(root, ".cursor/mcp.json", JSON.stringify({ mcpServers: { docs: { command: "npx", args: ["docs-b"] } } }));
    const ids = analyze(root).report.findings.map((finding) => finding.id);
    expect(ids).toContain("MCP02");
    expect(ids).not.toContain("MCP01");
  });
});

describe("explain", () => {
  it("shows load order, a token estimate, and a shadowed AGENTS.md", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n\nAlways run tests.\n");
    write(root, "CLAUDE.md", "@AGENTS.md\n\nClaude only.\n");
    const report = explainReport(root, ".");
    const claude = report.agents.find((agent) => agent.id === "claude");
    expect(claude?.instructions.some((file) => file.path === "CLAUDE.md" && file.role === "loaded")).toBe(true);
    expect(claude?.instructions.some((file) => file.path === "AGENTS.md" && file.role === "import")).toBe(true);
    expect(claude?.tokens).toBeGreaterThan(0);
    const gemini = report.agents.find((agent) => agent.id === "gemini");
    expect(gemini?.instructions.some((file) => file.path === "AGENTS.md" && file.role === "shadowed")).toBe(true);
  });

  it("does not call a CLAUDE.md symlink a shadowed AGENTS.md", () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    fs.symlinkSync("AGENTS.md", path.join(root, "CLAUDE.md"));
    const claude = explainReport(root, ".").agents.find((agent) => agent.id === "claude");
    expect(claude?.instructions.some((file) => file.path === "AGENTS.md" && file.role === "shadowed")).toBe(false);
  });

  it("prints explain JSON", async () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    const result = await capture(["explain", root, "--json"]);
    expect(result.code).toBe(0);
    const parsed = JSON.parse(result.out) as { agents: { id: string }[] };
    expect(parsed.agents.some((agent) => agent.id === "codex")).toBe(true);
  });
});

describe("init and mcp sync", () => {
  it("plans CLAUDE.md and GEMINI.md imports without writing", async () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    const result = await capture(["init", root]);
    expect(result.code).toBe(0);
    expect(result.out).toContain("dry-run");
    expect(result.out).toContain("CLAUDE.md");
    expect(fs.existsSync(path.join(root, "CLAUDE.md"))).toBe(false);
    expect(planInit(root, ["claude", "gemini"]).some((op) => op.path === "GEMINI.md" && op.kind === "write")).toBe(
      true,
    );
  });

  it("writes imports once and stays quiet on the second run", async () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    const first = await capture(["init", root, "--write"]);
    expect(first.code).toBe(0);
    expect(fs.readFileSync(path.join(root, "CLAUDE.md"), "utf8")).toContain("@AGENTS.md");
    expect(fs.readFileSync(path.join(root, "GEMINI.md"), "utf8")).toContain("@AGENTS.md");
    const second = await capture(["init", root, "--write"]);
    expect(second.out).toContain("already loads AGENTS.md");
  });

  it("syncs missing MCP servers without copying secrets", async () => {
    const root = repo();
    write(
      root,
      ".mcp.json",
      JSON.stringify({
        mcpServers: { docs: { command: "npx", args: ["docs"], env: { API_KEY: "secret-value" } } },
      }),
    );
    const preview = await capture(["sync", root, "--mcp", "--from", "claude"]);
    expect(preview.code).toBe(0);
    expect(preview.out).toContain(".cursor/mcp.json");
    expect(preview.out).not.toContain("secret-value");
    expect(fs.existsSync(path.join(root, ".cursor/mcp.json"))).toBe(false);

    const written = await capture(["sync", root, "--write", "--mcp", "--from", "claude"]);
    expect(written.code).toBe(0);
    const cursor = fs.readFileSync(path.join(root, ".cursor/mcp.json"), "utf8");
    expect(cursor).toContain("docs");
    expect(cursor).toContain("npx");
    expect(cursor).not.toContain("secret-value");
    expect(cursor).not.toContain("API_KEY");
    const again = await capture(["sync", root, "--write", "--mcp", "--from", "claude"]);
    expect(again.out).toContain("already");
  });
});

describe("badge", () => {
  it("prints a markdown badge for the score", async () => {
    const root = repo();
    write(root, "AGENTS.md", "# Shared\n");
    const report = analyze(root).report;
    expect(formatBadge(report)).toContain(`agent-parity ${report.score}/100`);
    const result = await capture([root, "--badge", "--fail-on", "none"]);
    expect(result.out).toContain("img.shields.io/badge/");
    expect(result.out).toContain(String(report.score));
  });
});

it("loads configured Gemini context names exactly once", () => {
  const root = repo();
  write(root, ".gemini/settings.json", JSON.stringify({ context: { fileName: ["CONTEXT.md", "CONTEXT.md"] } }));
  write(root, "CONTEXT.md", "ok");
  write(root, "GEMINI.md", "ignored");
  expect(analyze(root).report.agents.gemini?.instructions).toBe("✓ CONTEXT.md");
});

it("orders OpenCode from workspace up without reversing Codex", () => {
  const root = repo();
  write(root, "AGENTS.md", "root");
  write(root, "pkg/AGENTS.md", "pkg");
  const agents = explainReport(root, "pkg", ["opencode", "codex"]).agents;
  expect(agents.map((a) => a.instructions.map((i) => i.path))).toEqual([
    ["pkg/AGENTS.md", "AGENTS.md"],
    ["AGENTS.md", "pkg/AGENTS.md"],
  ]);
});
