import { it, expect } from "vitest";
import { tempRepo, write } from "./helpers.js";
import { copilotCliMcp, scanRepo } from "../src/scan.js";
it("does not invent a server for an empty container", () => {
  const root = tempRepo();
  write(root, ".mcp.json", '{"mcpServers":{}}');
  expect(scanRepo(root).mcp[0]?.servers).toEqual([]);
});
it("resolves CLI MCP precedence independently of VS Code", () => {
  const root = tempRepo();
  for (const file of [".mcp.json", "pkg/.github/mcp.json", "pkg/.mcp.json"])
    write(root, file, '{"mcpServers":{"same":{"command":"node"}}}');
  write(root, ".vscode/mcp.json", '{"servers":{"other":{"command":"node"}}}');
  expect(copilotCliMcp(root, "pkg")).toEqual([{ name: "same", file: "pkg/.mcp.json" }]);
  expect(() => copilotCliMcp(root, "..")).toThrow();
});
import { explainReport, explainDir } from "../src/explain.js";
import { symlink } from "./helpers.js";
it("shows CLI provenance separately while retaining project-wide sources", () => {
  const root = tempRepo();
  write(root, ".vscode/mcp.json", '{"servers":{"editor":{"command":"node"}}}');
  write(root, "pkg/.github/mcp.json", '{"mcpServers":{"docs":{"command":"node"}}}');
  const agent = explainReport(root, "pkg", ["copilot"]).agents[0];
  expect(agent?.copilotCli?.servers).toEqual([{ name: "docs", file: "pkg/.github/mcp.json" }]);
  expect(agent?.mcp[0]?.servers).toContain("editor");
  expect(explainDir(root, "pkg", ["copilot"])).toContain("Copilot CLI MCP: docs (pkg/.github/mcp.json)");
  write(root, "pkg/.mcp.json", "{");
  expect(explainReport(root, "pkg", ["copilot"]).agents[0]?.copilotCli?.error).toContain("pkg/.mcp.json");
});
it.skipIf(process.platform === "win32")("refuses external CLI MCP targets", () => {
  const root = tempRepo(),
    other = tempRepo();
  write(other, ".mcp.json", "{}");
  symlink(root, "pkg", other);
  expect(() => copilotCliMcp(root, "pkg")).toThrow(/outside/);
});
