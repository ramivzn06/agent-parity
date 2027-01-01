import { expect, it } from "vitest";
import { verifyProject } from "../src/verify.js";
import { tempRepo, write } from "./helpers.js";

const file = "src/app.ts";
const shared = { file, agents: ["claude", "codex"], require: ["AGENTS.md"] };

function fixture(...tests: unknown[]) {
  const root = tempRepo();
  write(root, file, "export {}");
  write(root, "AGENTS.md", "Always run tests.");
  write(root, "agent-parity.tests.json", JSON.stringify({ tests }));
  return root;
}

it("detects a lost Claude import independently of Codex and verifies its repair", () => {
  const root = fixture(shared);
  write(root, "CLAUDE.md", "See AGENTS.md");
  const report = verifyProject(root);
  expect(report.passed).toBe(false);
  expect(report.results).toHaveLength(2);
  expect(report.results).toContainEqual(
    expect.objectContaining({ agent: "claude", file, source: "AGENTS.md", status: "missing" }),
  );
  expect(report.results).toContainEqual(
    expect.objectContaining({ agent: "codex", file, source: "AGENTS.md", status: "pass" }),
  );
  write(root, "CLAUDE.md", "@AGENTS.md");
  expect(verifyProject(root).passed).toBe(true);
});

it("checks both sides of a file scope and flags a forbidden rule that becomes global", () => {
  const source = ".cursor/rules/local.mdc";
  const agents = ["cursor"];
  const other = "docs/readme.md";
  const root = fixture({ file, agents, require: [source] }, { file: other, agents, forbid: [source] });
  write(root, other, "Read me.");
  write(root, source, "---\nglobs: src/*.ts\n---\nUse strict types.");
  expect(verifyProject(root).passed).toBe(true);
  write(root, source, "---\nalwaysApply: true\n---\nUse strict types.");
  const report = verifyProject(root);
  expect(report.passed).toBe(false);
  expect(report.results).toContainEqual(
    expect.objectContaining({ file: other, agent: "cursor", source, status: "forbidden" }),
  );
});

it("distinguishes a conditional instruction from a missing one", () => {
  const source = ".cursor/rules/manual.mdc";
  const root = fixture({ file, agents: ["cursor"], require: [source] });
  write(root, source, "---\ndescription: When needed\n---\nCheck types.");
  expect(verifyProject(root).results[0]?.status).toBe("uncertain");
});

it("rejects empty suites, invalid agents, missing expectations and escaping paths", () => {
  for (const root of [
    fixture(),
    fixture({ ...shared, agents: ["unknown"] }),
    fixture({ file, agents: ["claude"] }),
    fixture({ ...shared, file: "../app.ts" }),
    fixture({ ...shared, require: ["../AGENTS.md"] }),
  ])
    expect(() => verifyProject(root)).toThrow();
});
