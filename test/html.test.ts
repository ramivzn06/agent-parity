import { expect, it } from "vitest";
import { formatHtml } from "../src/html.js";
import { analyze } from "../src/report.js";
import { tempRepo, write } from "./helpers.js";
it("escapes untrusted findings without embedding instruction bodies", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "PRIVATE_TEST_LINE");
  write(root, "CLAUDE.md", "See AGENTS.md");
  const report = analyze(root, {}).report;
  report.findings[0]!.message = "</script><img src=x onerror=alert(1)>";
  const html = formatHtml(report);
  expect(html).toContain("&lt;img");
  expect(html).not.toContain("<img");
  expect(html).not.toContain("PRIVATE_TEST_LINE");
  expect(html).toContain("Content-Security-Policy");
});
it("prioritizes repairs and provides scoped filters with a reset", () => {
  const root = tempRepo();
  write(root, "AGENTS.md", "Always use pnpm.");
  write(root, "CLAUDE.md", "See AGENTS.md\nNever use pnpm.");
  const report = analyze(root, { conflicts: true }).report;
  report.findings.reverse();
  const html = formatHtml(report);
  expect(html.indexOf("INS02")).toBeLessThan(html.indexOf("CON01"));
  expect(html).toContain("agent-parity doctor");
  expect(html).toContain("Reset filters");
  expect(html).toContain('aria-live="polite"');
  expect(html).not.toContain("unsafe-inline");
});
it("suggests the read-only setup preview for a blank project", () => {
  expect(formatHtml(analyze(tempRepo(), {}).report)).toContain("agent-parity init");
});
