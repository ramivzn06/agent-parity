// Run the packed CLI outside the checkout with no installed packages.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-parity-package-"));
try {
  const [packed] = JSON.parse(
    execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", dir], { encoding: "utf8" }),
  );
  execFileSync("tar", ["-xzf", packed.filename], { cwd: dir });
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package/package.json"), "utf8"));
  for (const field of ["dependencies", "optionalDependencies", "peerDependencies"])
    assert.deepEqual(Object.keys(pkg[field] ?? {}), []);
  const cwd = path.join(dir, "project");
  fs.mkdirSync(cwd);
  const run = (...args) =>
    execFileSync(process.execPath, [path.join(dir, "package", pkg.bin["agent-parity"]), ...args], {
      cwd,
      env: { ...process.env, HOME: dir, USERPROFILE: dir },
      encoding: "utf8",
    });
  assert.equal(run("--version").trim(), pkg.version);
  assert.match(run("--demo"), /CLAUDE.md/);
  assert.deepEqual(JSON.parse(run("compare", "claude", "codex", "--json")).instructions.shared, []);
  assert.match(run(), /Score 100/);
  assert.match(run(), /agent-parity init/);
  assert.match(run("compare", "claude", "codex"), /agent-parity init/);
  assert.equal(JSON.parse(run("--json")).version, pkg.version);
  assert.deepEqual(fs.readdirSync(cwd), []);
  assert.match(run("rules", "CON01"), /CON01/);
  fs.writeFileSync(path.join(cwd, "AGENTS.md"), "Always use pnpm.");
  const original = "See AGENTS.md\nNever use pnpm.";
  fs.writeFileSync(path.join(cwd, "CLAUDE.md"), original);
  assert.match(run("trace", "AGENTS.md", "--explain"), /Codex/);
  JSON.parse(run("context", "--json"));
  assert.match(run("doctor"), /INS02/);
  run("--html", "--fail-on", "none");
  assert.match(fs.readFileSync(path.join(cwd, "agent-parity.html"), "utf8"), /CON01/);
  fs.writeFileSync(path.join(cwd, "login.ts"), "");
  assert.throws(
    () => run("verify", "--init", "login.ts", "--json"),
    (e) => e.status === 1 && JSON.parse(e.stdout).results.length === 2,
  );
  assert.throws(
    () => run("verify", "--init", "login.ts"),
    (e) => e.status === 2,
  );
  run("doctor", "--write", "--yes");
  assert.equal(JSON.parse(run("verify", "--json")).passed, true);
  assert.match(run("undo"), /Restored/);
  assert.equal(fs.readFileSync(path.join(cwd, "CLAUDE.md"), "utf8"), original);
  const baseline = run("arena", "--json");
  fs.writeFileSync(path.join(cwd, "base.json"), baseline);
  const compare = (file) => run("history", "--compare", "base.json", file, "--json");
  assert.equal(JSON.parse(compare("base.json")).unchanged, 12);
  const candidate = JSON.parse(baseline);
  Object.assign(
    candidate.rows.find((r) => r.passed),
    { passed: false, firstPass: false, failed: 1 },
  );
  fs.writeFileSync(path.join(cwd, "candidate.json"), JSON.stringify(candidate));
  assert.throws(
    () => compare("candidate.json"),
    (e) => e.status === 1 && JSON.parse(e.stdout).regressions === 1,
  );
  fs.writeFileSync(path.join(cwd, "bad.json"), "{}");
  assert.throws(
    () => compare("bad.json"),
    (e) => e.status === 2,
  );
  console.log("Packed CLI passed without installed dependencies", pkg.version);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
