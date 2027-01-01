import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { it, expect, afterEach, vi } from "vitest";
import { main } from "../src/cli.js";
import { changedFiles } from "../src/adopt.js";
import { scanRepo } from "../src/scan.js";
import { explainReport } from "../src/explain.js";
import { findUnsupportedInterpolation } from "../src/secrets.js";
import { planMcpSync, applyMcpSync } from "../src/mcp.js";
import { tempRepo, write, symlink } from "./helpers.js";
const dirs: string[] = [];
function repo() {
  const root = tempRepo();
  dirs.push(root);
  return root;
}
afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});
const src = JSON.stringify({ mcpServers: { docs: { command: "node" } } });
it("validates before init", async () => {
  const root = repo();
  expect(await main(["sync", root, "--mcp", "--write"])).toBe(2);
  expect(fs.readdirSync(root)).toEqual([]);
});
it.each(["{", "[]", '{"mcpServers":false}', '{"active":1 //comment\n}'])(
  "preserves unsupported destination %s",
  async (bad) => {
    const root = repo();
    write(root, ".mcp.json", src);
    write(root, ".cursor/mcp.json", bad);
    expect(await main(["sync", root, "--mcp", "--from", "claude", "--agents", "cursor", "--write"])).toBe(2);
    expect(fs.readFileSync(path.join(root, ".cursor/mcp.json"), "utf8")).toBe(bad);
    expect(fs.existsSync(path.join(root, "AGENTS.md"))).toBe(false);
  },
);
it("refuses stale plan", () => {
  const root = repo();
  write(root, ".mcp.json", src);
  const plans = planMcpSync(root, scanRepo(root), "claude", ["cursor"]);
  write(root, ".cursor/mcp.json", "{}");
  expect(() => applyMcpSync(root, plans)).toThrow(/changed/);
});
it.skipIf(process.platform === "win32")("refuses linked parent", () => {
  const root = repo();
  write(root, ".mcp.json", src);
  symlink(root, ".cursor", repo());
  expect(() => planMcpSync(root, scanRepo(root), "claude", ["cursor"])).toThrow(/linked/);
});
it("respects documented Cursor env placeholder", () => {
  const root = repo();
  write(
    root,
    ".cursor/mcp.json",
    JSON.stringify({ mcpServers: { docs: { command: "node", env: { TOKEN: "${env:TOKEN}" } } } }),
  );
  expect(scanRepo(root).mcp).toHaveLength(1);
  expect(findUnsupportedInterpolation(scanRepo(root))).toEqual([]);
});
it("prefers Devin global rules", () => {
  const root = repo();
  for (const dir of [".windsurf", ".devin"]) write(root, dir + "/global_rules.md", "test");
  expect(explainReport(root, ".", ["windsurf"]).agents[0]?.rules.map((r) => r.path)).toEqual([
    ".devin/global_rules.md",
  ]);
});
it("keeps UTF-8 names under Git subdirectory", () => {
  const root = repo(),
    git = (...args: string[]) => execFileSync("git", ["-C", root, ...args]);
  git("init", "-q");
  write(root, "pkg/AGENTS.md", "a");
  git("add", ".");
  git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "initial");
  write(root, "pkg/AGENTS.md", "b");
  write(root, "pkg/été.md", "c");
  expect([...(changedFiles(path.join(root, "pkg"), "HEAD") ?? [])].map((s) => s.normalize())).toEqual([
    "AGENTS.md",
    "été.md",
  ]);
});
it.each(["claude", "cursor"])("leaves instructions and files untouched on no-op sync to %s", async (agent) => {
  const root = repo();
  write(root, ".mcp.json", src);
  write(root, ".cursor/mcp.json", src);
  expect(await main(["sync", root, "--mcp", "--from", "claude", "--agents", agent, "--write"])).toBe(0);
  expect(fs.existsSync(path.join(root, "AGENTS.md"))).toBe(false);
  expect(fs.readFileSync(path.join(root, ".cursor/mcp.json"), "utf8")).toBe(src);
});
it("distinguishes an absent source from a broken source", async () => {
  const root = repo(),
    args = ["sync", root, "--mcp", "--from", "claude", "--write"];
  expect(await main(args)).toBe(0);
  expect(fs.readdirSync(root)).toEqual([]);
  write(root, ".mcp.json", "{");
  expect(await main(args)).toBe(2);
  expect(fs.readdirSync(root)).toEqual([".mcp.json"]);
});
it("refuses invalid --fix-mcp destinations without discarding JSONC", async () => {
  const root = repo();
  write(root, ".mcp.json", src);
  const text = '{//comment\n"mcp":{}}';
  write(root, "opencode.jsonc", text);
  expect(await main([root, "--fix-mcp", "--from", "claude", "--agents", "opencode", "--yes"])).toBe(2);
  expect(fs.readFileSync(path.join(root, "opencode.jsonc"), "utf8")).toBe(text);
  expect(fs.existsSync(path.join(root, "opencode.json"))).toBe(false);
});
it("refuses hard-linked files", () => {
  const root = repo();
  write(root, ".mcp.json", src);
  write(root, ".cursor/mcp.json", "{}");
  fs.linkSync(path.join(root, ".cursor/mcp.json"), path.join(root, "alias"));
  expect(() => planMcpSync(root, scanRepo(root), "claude", ["cursor"])).toThrow(/linked/);
});
it.skipIf(process.platform === "win32")("refuses symlink destinations", () => {
  const root = repo();
  write(root, ".mcp.json", src);
  write(root, "target", "{}");
  symlink(root, ".cursor/mcp.json", "../target");
  expect(() => planMcpSync(root, scanRepo(root), "claude", ["cursor"])).toThrow(/linked/);
});
it("stages all writes before init and cleans up on failure", async () => {
  const root = repo();
  write(root, ".mcp.json", src);
  write(root, ".cursor/mcp.json", "{}");
  write(root, ".gemini/settings.json", "{}");
  const spy = vi
    .spyOn(fs, "writeFileSync")
    .mockImplementationOnce(() => {})
    .mockImplementationOnce(() => {
      throw new Error("simulated failure");
    });
  try {
    expect(await main(["sync", root, "--write", "--mcp", "--from", "claude", "--agents", "cursor,gemini"])).toBe(2);
    expect(spy).toHaveBeenCalledTimes(2);
  } finally {
    spy.mockRestore();
  }
  expect(fs.existsSync(path.join(root, "AGENTS.md"))).toBe(false);
  for (const file of [".cursor/mcp.json", ".gemini/settings.json"]) {
    expect(fs.readFileSync(path.join(root, file), "utf8")).toBe("{}");
    expect(fs.readdirSync(path.dirname(path.join(root, file)))).toEqual([path.basename(file)]);
  }
});
it("respects OpenCode syntax and preserves flat maps when adding servers", () => {
  const root = repo();
  write(root, ".mcp.json", src);
  write(
    root,
    "opencode.json",
    JSON.stringify({ mcp: { local: { type: "remote", url: "https://example.org/{env:K}" } } }),
  );
  const scan = scanRepo(root);
  expect(findUnsupportedInterpolation(scan)).toEqual([]);
  applyMcpSync(root, planMcpSync(root, scan, "claude", ["opencode"]));
  expect(scanRepo(root).mcp.find((s) => s.file === "opencode.json")?.servers).toEqual(["docs", "local"]);
});

it.each([
  { url: "https://reader:sentinel@example.org/mcp" },
  { url: "https://example.org/mcp?api%5Fkey=sentinel" },
  { url: "https://example.org/mcp?region=eu&X-Amz-Signature=sentinel" },
  { command: "node", args: ["--access-token", "sentinel"] },
  { command: "node", args: ["--api-key=sentinel"] },
  { command: "node", args: ["-H", "Authorization: Bearer sentinel"] },
  { command: "node", args: ["ghp_" + "sentinel".repeat(4)] },
  { command: "node", args: ["--endpoint=https://reader:sentinel@example.org/mcp"] },
  { command: "node", args: ["--db", "postgres://user:sentinel@localhost/db"] },
])("rejects likely inline credentials before planning any writes (%#)", async (server) => {
  const root = repo();
  const data = JSON.stringify({ mcpServers: { safe: { command: "node" }, unsafe: server } });
  write(root, ".mcp.json", data);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  try {
    for (const args of [
      ["sync", root, "--mcp", "--write"],
      [root, "--fix-mcp", "--yes"],
    ]) {
      expect(await main([...args, "--from", "claude", "--agents", "cursor"])).toBe(2);
    }
    const messages = stderr.mock.calls.map((call) => call[0]).join("");
    expect(messages).toContain("credentials");
    expect(messages).not.toContain("sentinel");
  } finally {
    stderr.mockRestore();
  }
  expect(fs.readdirSync(root)).toEqual([".mcp.json"]);
  expect(fs.readFileSync(path.join(root, ".mcp.json"), "utf8")).toBe(data);
});
it("allows literal-free references and unrelated query parameters", () => {
  const root = repo();
  write(
    root,
    ".mcp.json",
    JSON.stringify({
      mcpServers: {
        remote: { url: "https://example.org/mcp?region=eu&token=${TOKEN}" },
        local: {
          command: "node",
          args: ["--token", "${API_TOKEN}", "--max-tokens", "900", "-H", "Authorization: Bearer ${TOKEN}"],
        },
      },
    }),
  );
  const plans = planMcpSync(root, scanRepo(root), "claude", ["cursor"]);
  expect(plans[0]?.added).toEqual(["local", "remote"]);
});
