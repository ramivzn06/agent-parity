const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { Worker } = require("node:worker_threads");
const meta = require("./package.json");
function fixture(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "parity-editor-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const root = path.join(base, "project");
  fs.mkdirSync(root);
  const file = path.join(root, "index.ts");
  fs.writeFileSync(file, "");
  fs.writeFileSync(path.join(root, "AGENTS.md"), "Always use pnpm.");
  fs.writeFileSync(path.join(root, "CLAUDE.md"), "See AGENTS.md\nNever use pnpm.");
  fs.copyFileSync(path.join(__dirname, "analyze.mjs"), path.join(base, "analyze.mjs"));
  fs.cpSync(path.join(__dirname, "../dist"), path.join(base, "dist"), { recursive: true });
  fs.writeFileSync(path.join(base, "package.json"), JSON.stringify(meta));
  fs.writeFileSync(path.join(base, "dist", "package.json"), '{"type":"module"}');
  const run = (preview = false, source = file, verify = false) =>
    new Promise((resolve, reject) => {
      const worker = new Worker(path.join(base, "analyze.mjs"), {
        workerData: { root, file: source, preview, verify },
      });
      worker.once("error", reject);
      worker.once("message", resolve);
      worker.once("exit", () => reject(new Error("No worker response")));
    });
  return { base, root, run };
}
test("a trusted folder is required", () => {
  assert.equal(meta.capabilities.untrustedWorkspaces.supported, false);
  assert.equal(meta.capabilities.virtualWorkspaces.supported, false);
  assert.equal(meta.contributes.views.explorer[0].when, "isWorkspaceTrusted");
});
test("trace, conflicts and read-only previews use the bundled workspace engine", async (t) => {
  const { root, run } = fixture(t);
  const result = await run();
  assert.equal(result.error, undefined);
  assert.ok(
    result.trace.agents
      .find((a) => a.id === "codex")
      .entries.some((e) => e.path === "AGENTS.md" && e.status === "loaded"),
  );
  assert.ok(result.issues.some((f) => f.id === "CON01"));
  assert.ok(result.issues.some((f) => f.id === "INS02" && f.preview));
  const { diff } = await run(true);
  assert.match(diff, /\+@AGENTS.md/);
  assert.equal(fs.readFileSync(path.join(root, "CLAUDE.md"), "utf8"), "See AGENTS.md\nNever use pnpm.");
  fs.writeFileSync(path.join(root, "agent-parity.config.json"), '{"agents":["codex"]}');
  assert.deepEqual(
    (await run()).trace.agents.map((a) => a.id),
    ["codex"],
  );
});
test("rejects out-of-folder targets and recovers after a config edit", async (t) => {
  const { run, base, root } = fixture(t);
  assert.match((await run(false, path.join(base, "package.json"))).error, /inside/);
  const config = path.join(root, "agent-parity.config.json");
  fs.writeFileSync(config, "{");
  assert.match((await run()).error, /agent-parity.config/);
  fs.writeFileSync(config, "{}");
  assert.equal((await run()).trace.file, "index.ts");
});

test("visibility tests identify failure, invalid suite and recovery", async (t) => {
  const { root, run } = fixture(t);
  const suite = path.join(root, "agent-parity.tests.json");
  const check = () => run(false, undefined, true);
  assert.match((await check()).error, /verify --init/);
  fs.writeFileSync(suite, "{}");
  assert.match((await check()).error, /tests/);
  fs.writeFileSync(
    suite,
    JSON.stringify({ tests: [{ file: "index.ts", agents: ["claude", "codex"], require: ["AGENTS.md"] }] }),
  );
  assert.match((await check()).verification, /MISSING/);
  fs.writeFileSync(path.join(root, "CLAUDE.md"), "@AGENTS.md");
  assert.equal((await check()).passed, true);
});
