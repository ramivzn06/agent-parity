// Browser-only bridge. Never send imported reports to any server.
import { browserRun } from "./engine.js";
import { fixture } from "./fixture.js";
const suiteVersion = fixture.version;
let imported = null,
  fixed = false,
  preview = null;
const runs = [],
  events = [];
function log(message) {
  events.unshift({ time: new Date().toISOString(), message });
  events.length = Math.min(500, events.length);
}
log("Sample project · static scan loaded");
export function snapshot() {
  const report = imported ?? (fixed ? fixture.after : fixture.before);
  return { ...report, imported: !!imported, fixed, optimization: preview, runs, events, busy: false };
}
export function changeDemo() {
  if (imported) {
    imported = null;
    fixed = false;
    log("Sample project restored");
  } else {
    fixed = !fixed;
    log(fixed ? "CLAUDE.md · @AGENTS.md added in sample" : "Sample reset · import removed");
  }
}
function str(x, max = 4000) {
  if (typeof x !== "string" || x.length > max) throw Error("Invalid text");
  return x;
}
export async function openReport(file) {
  if (!file || file.size > 2 * 1024 * 1024) throw Error("Choose a JSON report up to 2 MiB.");
  const input = JSON.parse(await file.text());
  if (
    input.schemaVersion !== 1 ||
    !Number.isInteger(input.score) ||
    input.score < 0 ||
    input.score > 100 ||
    !Array.isArray(input.findings) ||
    input.findings.length > 1000 ||
    !input.agents ||
    typeof input.agents !== "object" ||
    Array.isArray(input.agents) ||
    Object.keys(input.agents).length > 32
  )
    throw Error("Unsupported report");
  const label = (id) => (Object.hasOwn(fixture.labels, id) ? fixture.labels[id] : str(id, 60));
  const agents = Object.entries(input.agents).map(([id, a]) => ({
    name: label(id),
    instructions: str(a.instructions),
    skills: str(a.skills),
    mcp: str(a.mcp),
  }));
  const findings = input.findings.map((f) => {
    if (
      !["error", "warn", "info"].includes(f.severity) ||
      !/^[A-Z]{2,12}[0-9]{2,4}$/.test(str(f.id, 16)) ||
      !Array.isArray(f.agents_affected)
    )
      throw Error("Unsupported finding");
    return {
      id: f.id,
      severity: f.severity,
      file: str(f.file),
      message: str(f.message),
      detail: str(f.detail ?? ""),
      line: Number.isSafeInteger(f.line) ? f.line : null,
      agents: f.agents_affected.map(label),
      preview: ["import", "symlink"].includes(f.fix?.kind),
    };
  });
  imported = { project: "Imported report", agents, findings, score: input.score };
  log("Report opened in this tab");
}
export function execute(action, n) {
  if (action === "optimize") {
    preview = fixture.preview;
    log("Sample · three directive templates prepared");
    return;
  }
  const run = { ...browserRun(n), version: suiteVersion };
  runs.unshift(run);
  if (runs.length > 30) runs.pop();
  log("Arithmetic v1 · reference run started");
  for (const r of run.rows)
    log(r.agent + " · " + r.task + " · " + (r.firstPass ? "first pass" : r.passed ? "recovered" : "failed"));
  log("Run complete · " + run.rows.length + " results");
}
export function download() {
  const text =
    runs
      .flatMap(({ schemaVersion, version, suite, id, time, rows }) =>
        rows.map((row) =>
          JSON.stringify({
            ...row,
            schemaVersion,
            version,
            suite,
            run: id,
            time,
            environment: "browser",
            standard: null,
            fingerprints: [],
          }),
        ),
      )
      .join("\n") + "\n";
  const url = URL.createObjectURL(new Blob([text], { type: "application/x-ndjson" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "arena-browser.jsonl";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
