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
