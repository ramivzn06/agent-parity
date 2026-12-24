import { describe, expect, it } from "vitest";
import { markdownImports, openCodeMcpServers, parseJsonc, tomlMcpServers } from "../src/parse.js";

describe("parsers", () => {
  it("ignores @imports inside code", () => {
    const text = "See @AGENTS.md\n\n```\n@not-an-import.md\n```\n\nAnd `@also-not.md`.\n";
    expect(markdownImports(text).map((item) => item.path)).toEqual(["AGENTS.md"]);
  });

  it("parses JSONC and Codex TOML server tables", () => {
    expect(parseJsonc('{\n  // c\n  "mcpServers": { "a": {} },\n}\n')).toEqual({ mcpServers: { a: {} } });
    expect(tomlMcpServers('[mcp_servers.docs]\ncommand = "x"\n\n[mcp_servers."openaiDeveloperDocs"]\n')).toEqual([
      "docs",
      "openaiDeveloperDocs",
    ]);
  });

  it("reads both OpenCode MCP shapes", () => {
    expect(openCodeMcpServers({ mcp: { playwright: { type: "local" } } })).toEqual(["playwright"]);
    expect(openCodeMcpServers({ mcp: { servers: { docs: { type: "remote" } } } })).toEqual(["docs"]);
  });
});
