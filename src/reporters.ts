import type { Finding, Report } from "./types.js";

function xml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function escapeCommand(value: string): string {
  return value.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
}
export function formatGithub(report: Report): string {
  const lines: string[] = [];
  for (const finding of report.findings) {
    const level = finding.severity === "error" ? "error" : finding.severity === "warn" ? "warning" : "notice";
    const file = escapeCommand(finding.file.replaceAll("\\", "/")).replaceAll(":", "%3A").replaceAll(",", "%2C");
    const line = finding.line && finding.line > 0 ? `,line=${finding.line}` : "";
    lines.push(`::${level} file=${file}${line},title=${finding.id}::${escapeCommand(finding.message)}`);
  }
  return `${lines.join("\n")}${lines.length ? "\n" : ""}`;
}

export function formatJunit(report: Report): string {
  const cases = report.findings
    .map((finding) => {
      const body = xml(`${finding.file}: ${finding.message}`);
      if (finding.severity === "info") {
        return `    <testcase name="${xml(finding.id)}" classname="agent-parity"><skipped message="${body}"/></testcase>`;
      }
      const tag = finding.severity === "error" ? "failure" : "failure";
      return `    <testcase name="${xml(finding.id)}" classname="agent-parity"><${tag} message="${body}">${body}</${tag}></testcase>`;
    })
    .join("\n");
  const failures = report.findings.filter((finding) => finding.severity !== "info").length;
  return `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="agent-parity" tests="${report.findings.length}" failures="${failures}">
${cases}
</testsuite>
`;
}

export function formatMarkdown(report: Report): string {
  const lines = [`# agent-parity ${report.score}/100`, ""];
  lines.push("| Agent | Instructions | Skills | MCP |");
  lines.push("| --- | --- | --- | --- |");
  for (const [agent, col] of Object.entries(report.agents)) {
    lines.push(`| ${agent} | ${col.instructions} | ${col.skills} | ${col.mcp} |`);
  }
  lines.push("");
  if (report.findings.length === 0) lines.push("No parity findings.");
  for (const finding of report.findings) {
    lines.push(`- **${finding.id}** (${finding.severity}) \`${finding.file}\`: ${finding.message}`);
    if (finding.helpUri) lines.push(`  - ${finding.helpUri}`);
  }
  return `${lines.join("\n")}\n`;
}

export function findingHelp(finding: Finding): Finding {
  return finding;
}
