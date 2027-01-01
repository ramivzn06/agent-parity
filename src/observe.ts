import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

const expected = ["CLAUDE.md", "AGENTS.md", ".claude/rules/project.md"];
type Event = { path: string; memoryType: "Project"; loadReason: "session_start" | "include" };
export type ClaudeObservation = {
  schemaVersion: 1;
  agent: "claude";
  version: string;
  fixture: "instructions-v1";
  evidence: "InstructionsLoaded";
  status: "observed" | "unavailable";
  events: Event[];
  missing: string[];
  reason?: string;
};

// Reduce the hook payload inside the child. Never persist raw hooks, transcript
// paths, session IDs, instruction text, or paths outside this specific fixture.
const hook = `
const fs = require("node:fs"), path = require("node:path");
const e = JSON.parse(fs.readFileSync(0,"utf8"));
if (e.hook_event_name === "InstructionsLoaded" && e.memory_type === "Project" &&
    ["session_start","include"].includes(e.load_reason) && typeof e.file_path === "string" && path.isAbsolute(e.file_path)){
  const name = path.relative(process.cwd(), e.file_path).split(path.sep).join("/");
  if (${JSON.stringify(expected)}.includes(name))
    fs.appendFileSync("loads.jsonl",JSON.stringify({path:name,memoryType:"Project",loadReason:e.load_reason})+"\\n");
}
`;

export function probeClaude(): ClaudeObservation {
  const base: ClaudeObservation = {
    schemaVersion: 1,
    agent: "claude",
    version: "unknown",
    fixture: "instructions-v1",
    evidence: "InstructionsLoaded",
    status: "unavailable",
    events: [],
    missing: [],
  };
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "agent-parity-observe-")));
  try {
    const cwd = path.join(tmp, "project");
    fs.mkdirSync(path.join(cwd, ".claude", "rules"), { recursive: true });
    fs.mkdirSync(path.join(cwd, ".git"));
    const write = (name: string, text: string) =>
      fs.writeFileSync(path.join(cwd, name), text, { flag: "wx", mode: 0o600 });
    write("CLAUDE.md", "@AGENTS.md\n");
    write("AGENTS.md", "Use pnpm.\n");
    write(".claude/rules/project.md", "Run tests before committing.\n");
    write("capture.cjs", hook);
    write("loads.jsonl", "");
    const capture = [{ hooks: [{ type: "command", command: "node capture.cjs", timeout: 5 }] }];
    // SessionStart also consumes its input to let asynchronous load hooks finish.
    write("settings.json", JSON.stringify({ hooks: { InstructionsLoaded: capture, SessionStart: capture } }));
    const env: NodeJS.ProcessEnv = {
      PATH: [
        path.dirname(process.execPath),
        ...(process.env.PATH ?? "").split(path.delimiter).filter((p) => path.isAbsolute(p)),
      ].join(path.delimiter),
      HOME: tmp,
      USERPROFILE: tmp,
      TMPDIR: tmp,
      TMP: tmp,
      TEMP: tmp,
      CLAUDE_CONFIG_DIR: path.join(tmp, "config"),
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
      DISABLE_AUTOUPDATER: "1",
      ANTHROPIC_BASE_URL: "http://127.0.0.1:1",
    };
    if (process.platform === "win32" && process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
    const run = (args: string[]) =>
      spawnSync("claude", args, {
        cwd,
        env,
        timeout: 15000,
        killSignal: "SIGKILL",
        stdio: ["ignore", "pipe", "ignore"],
        encoding: "utf8",
        maxBuffer: 65536,
        windowsHide: true,
      });
    const version = run(["--version"]);
    const match = version.stdout?.match(/^(\d+\.\d+\.\d+)\s+\(Claude Code\)/m);
    if (version.status !== 0 || !match?.[1])
      return { ...base, reason: "Install the Claude Code executable on PATH and check claude --version." };
    base.version = match[1];
    const runResult = run([
      "--init-only",
      "--setting-sources",
      "project",
      "--strict-mcp-config",
      "--settings",
      "./settings.json",
    ]);
    if (runResult.status !== 0)
      return { ...base, reason: "Claude Code initialization failed. Check --init-only support and hook permissions." };
    const events: Event[] = [];
    for (const raw of fs.readFileSync(path.join(cwd, "loads.jsonl"), "utf8").split("\n").filter(Boolean)) {
      const e = JSON.parse(raw);
      if (
        expected.includes(e.path) &&
        e.memoryType === "Project" &&
        ["session_start", "include"].includes(e.loadReason)
      ) {
        events.push({ path: e.path, memoryType: e.memoryType, loadReason: e.loadReason });
      }
    }
    if (!events.length)
      return { ...base, reason: "No InstructionsLoaded evidence. Check hook support and managed settings." };
    events.sort(
      (a, b) => expected.indexOf(a.path) - expected.indexOf(b.path) || a.loadReason.localeCompare(b.loadReason),
    );
    return {
      ...base,
      status: "observed",
      events,
      missing: expected.filter((name) => !events.some((e) => e.path === name)),
    };
  } catch {
    return { ...base, reason: "Could not collect valid events in the temporary project." };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
  }
}

export async function observe(argv: string[]): Promise<number> {
  if (argv[0] !== "claude" || argv.length > 2 || (argv.length === 2 && argv[1] !== "--json"))
    throw new Error("Usage: agent-parity observe claude [--json]");
  const report = probeClaude();
  const lines = [
    "Claude Code " + report.version + " · synthetic startup · InstructionsLoaded",
    ...report.events.map((e) => "  Observed  " + e.path + " · " + e.loadReason),
    ...report.missing.map((file) => "  No event  " + file),
  ];
  if (report.reason) lines.push("Unavailable · " + report.reason);
  lines.push("Only startup loads are measured. No model response or instruction adherence was tested.");
  process.stdout.write((argv.includes("--json") ? JSON.stringify(report, null, 2) : lines.join("\n")) + "\n");
  return report.status === "unavailable" ? 2 : report.missing.length ? 1 : 0;
}
