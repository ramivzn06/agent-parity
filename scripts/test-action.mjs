import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const script = fs
  .readFileSync("action.yml", "utf8")
  .split("      run: |\n")[1]
  .split("    - name:")[0]
  .replace(/^        /gm, "");
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "parity-action-"));
try {
  const env = {
    ...process.env,
    GITHUB_ACTION_PATH: process.cwd(),
    AP_PATH: ".",
    AP_FAIL_ON: "error",
    AP_SARIF: "results.sarif",
    GITHUB_OUTPUT: path.join(cwd, "output"),
  };
  fs.writeFileSync(path.join(cwd, "AGENTS.md"), "Use pnpm.");
  fs.writeFileSync(path.join(cwd, "CLAUDE.md"), "See AGENTS.md");
  for (const [agent, status] of [
    ["claude", 1],
    ["gemini", 0],
    ["unknown", 2],
  ]) {
    fs.writeFileSync(env.GITHUB_OUTPUT, "");
    const result = spawnSync("bash", ["-c", script], { cwd, env: { ...env, AP_AGENTS: agent }, encoding: "utf8" });
    assert.equal(result.status, status === 2 ? 2 : 0, result.stderr);
    if (status === 2) continue;
    assert.equal(fs.readFileSync(env.GITHUB_OUTPUT, "utf8").trim(), "status=" + status);
    const read = (f) => JSON.parse(fs.readFileSync(path.join(cwd, f), "utf8"));
    const report = read("agent-parity.json");
    assert.deepEqual(Object.keys(report.agents), [agent]);
    assert.deepEqual(
      read("results.sarif").runs[0].results.map((r) => r.ruleId),
      report.findings.map((f) => f.id),
    );
    assert.equal(result.stdout.includes("INS02"), status === 1);
  }
} finally {
  fs.rmSync(cwd, { recursive: true, force: true });
}
