import { it, expect } from "vitest";
import { traceFile, formatTrace } from "../src/trace.js";
import { tempRepo, write, symlink } from "./helpers.js";

it("matches path rules with globstars, braces, inline and YAML lists and explains imports", () => {
  const root = tempRepo();
  write(root, "src/auth/login.ts", "ignored");
  write(root, "AGENTS.md", "Always run tests.");
  write(root, "CLAUDE.md", "@AGENTS.md");
  write(
    root,
    ".claude/rules/auth.md",
    "---\r\npaths:\r\n  - 'src/auth/**/*.{js,ts}'\r\n  - '**/*.tsx'\r\n---\r\nPrivate test text",
  );
  write(root, ".cursor/rules/login.mdc", '---\nglobs: ["**/log?n.ts","*.go"]\n---\nPrivate test text');
  write(
    root,
    ".github/instructions/style.instructions.md",
    '---\napplyTo: "docs/**,src/auth/*.ts"\n---\nPrivate test text',
  );
  write(root, ".devin/rules/auth.md", "---\ntrigger: glob\nglobs: src/**/*.ts\n---\nPrivate test text");
  const result = traceFile(root, "src\\auth\\login.ts", ["claude", "cursor", "copilot", "windsurf", "codex"]);
  expect(result.file).toBe("src/auth/login.ts");
  for (const agent of result.agents.slice(0, 4))
    expect(agent.entries.some((e) => e.kind === "rule" && e.status === "loaded")).toBe(true);
  expect(result.agents[4]?.entries.some((e) => e.kind === "rule")).toBe(false);
  expect(JSON.stringify(result)).not.toContain("Private test text");
  expect(formatTrace(result)).toContain("Add --explain");
  expect(formatTrace(result, true)).toContain("imported from CLAUDE.md");
  expect(formatTrace(result, true)).toContain("paths matched");
});

it("scopes nested rules and treats unsupported syntax and manual activation as uncertain", () => {
  const root = tempRepo();
  write(root, "pkg/src/login.ts", "code");
  write(root, "pkg/.cursor/rules/local.mdc", "---\nglobs: src/*.ts\n---\nlocal");
  write(root, "other/.cursor/rules/local.mdc", "---\nalwaysApply: true\n---\nalways");
  write(root, ".cursor/rules/js.mdc", "---\nglobs: src/*.js\n---\njs");
  write(root, ".cursor/rules/manual.mdc", "---\ndescription: When needed\n---\nmanual");
  write(root, ".cursor/rules/special.mdc", "---\nglobs: '**/[ab]*.ts'\n---\nspecial");
  write(root, ".cursor/rules/bad.mdc", "---\nglobs: '**/*.ts'\nbad");
  write(root, ".cursor/rules/global.mdc", "---\nalwaysApply: true\nglobs: '*.js'\n---\nglobal");
  const r = traceFile(root, "pkg/src/login.ts", ["cursor"]);
  const states = Object.fromEntries(r.agents[0]!.entries.map((e) => [e.path, e.status]));
  expect(states).toEqual({
    "pkg/.cursor/rules/local.mdc": "loaded",
    "other/.cursor/rules/local.mdc": "skipped",
    ".cursor/rules/js.mdc": "skipped",
    ".cursor/rules/manual.mdc": "uncertain",
    ".cursor/rules/special.mdc": "uncertain",
    ".cursor/rules/bad.mdc": "uncertain",
    ".cursor/rules/global.mdc": "loaded",
  });
});

it("refuses nonexistent and external files and explains empty scans", () => {
  const root = tempRepo(),
    other = tempRepo();
  write(other, "file", "external");
  write(root, "file", "internal");
  expect(() => traceFile(root, "missing")).toThrow(/existing file/);
  expect(() => traceFile(root, other + "/file")).toThrow(/inside/);
  expect(() => traceFile(root, ".")).toThrow(/file/);
  expect(formatTrace(traceFile(root, "file"))).toContain("agent-parity init");
  if (process.platform !== "win32") {
    symlink(root, "external", other + "/file");
    expect(() => traceFile(root, "external")).toThrow(/inside/);
  }
});

it("marks review-only guidance as uncertain and ignores codex instructions above budget", () => {
  const root = tempRepo();
  write(root, "file.ts", "test");
  write(root, "REVIEW.md", "review");
  write(root, "AGENTS.md", "123456789");
  write(root, ".codex/config.toml", "project_doc_max_bytes = 4");
  const r = traceFile(root, "file.ts", ["copilot", "codex"]);
  expect(r.agents[0]?.entries.find((e) => e.path === "REVIEW.md")?.status).toBe("uncertain");
  expect(r.agents[1]?.entries[0]?.reason).toContain("first 4");
});

it("keeps explicitly imported files visible when the automatic rule would not match", () => {
  const root = tempRepo();
  write(root, "login.ts", "test");
  write(root, "CLAUDE.md", "@.claude/rules/docs.md");
  write(root, ".claude/rules/docs.md", "---\npaths: docs/**\n---\nRead the docs");
  const result = traceFile(root, "login.ts", ["claude"]);
  expect(result.agents[0]?.entries.find((e) => e.path === ".claude/rules/docs.md")).toMatchObject({
    status: "loaded",
    reason: "imported from CLAUDE.md",
  });
});
