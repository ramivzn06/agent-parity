import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CHECK_DOCS } from "../src/docs.js";
import { AGENT_IDS } from "../src/types.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("docs", () => {
  it("gives every check a page with a rationale and a fix", () => {
    for (const id of Object.keys(CHECK_DOCS)) {
      const file = path.join(root, "docs/checks", `${id}.md`);
      const text = fs.readFileSync(file, "utf8");
      expect(text).toContain("## Rationale");
      expect(text).toContain("## Fix");
      expect(text).toContain(CHECK_DOCS[id]?.docs ?? "");
      const rule = fs.readFileSync(path.join(root, "docs/rules", `${id}.md`), "utf8");
      expect(rule).toContain("Date verified");
      expect(rule).toContain(CHECK_DOCS[id]?.docs ?? "");
    }
  });

  it("documents every supported agent with an official link", () => {
    const pages = [
      "claude-code.md",
      "codex.md",
      "cursor.md",
      "copilot.md",
      "gemini-cli.md",
      "opencode.md",
      "windsurf.md",
    ];
    expect(pages).toHaveLength(AGENT_IDS.length);
    for (const page of pages) {
      const text = fs.readFileSync(path.join(root, "docs/agents", page), "utf8");
      expect(text).toMatch(/https:\/\//);
    }
  });

  it("embeds the demo output from the recorded ollama run", () => {
    const svg = fs.readFileSync(path.join(root, "docs/demo.svg"), "utf8");
    expect(svg).toContain("agent-parity · ollama @ 9ef7066");
    expect(svg).toContain("INS02");
    expect(svg).toContain("INS04");
    expect(svg).toContain("Score 75/100");
  });
});
