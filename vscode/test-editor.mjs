// Optional integration test. Runs only with a fresh fixture and a temporary VS Code profile.
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
const dir = path.dirname(fileURLToPath(import.meta.url));
const root = fs.mkdtempSync(path.join(os.tmpdir(), "agent-parity-ide-"));
try {
  const { version } = createRequire(import.meta.url)("./package.json");
  execFileSync("unzip", ["-q", path.join(dir, "agent-parity-" + version + ".vsix"), "-d", root]);
  const project = path.join(root, "example");
  fs.mkdirSync(project);
  for (const [name, text] of [
    ["index.ts", ""],
    [
      "agent-parity.tests.json",
      JSON.stringify({ tests: [{ file: "index.ts", agents: ["claude", "codex"], require: ["AGENTS.md"] }] }),
    ],
    ["AGENTS.md", "Always use pnpm."],
    ["CLAUDE.md", "See AGENTS.md\nNever use pnpm."],
  ])
    fs.writeFileSync(path.join(project, name), text);
  const runtime = process.env.AGENT_PARITY_TEST_RUNTIME || root;
  if (runtime === root)
    execFileSync(
      process.execPath,
      [
        process.env.npm_execpath,
        "install",
        "--prefix",
        root,
        "--ignore-scripts",
        "--no-audit",
        "--no-fund",
        "@vscode/test-electron@4.0.0",
      ],
      { cwd: root, stdio: "inherit" },
    );
  process.chdir(runtime);
  const { runTests } = await import(
    pathToFileURL(createRequire(path.join(runtime, "package.json")).resolve("@vscode/test-electron"))
  );
  await runTests({
    version: "1.151.1",
    extensionDevelopmentPath: path.join(root, "extension"),
    extensionTestsPath: path.join(dir, "smoke.cjs"),
    launchArgs: [
      project,
      "--disable-extensions",
      "--disable-workspace-trust",
      "--disable-updates",
      "--skip-welcome",
      "--skip-release-notes",
      "--disable-telemetry",
      "--user-data-dir=" + path.join(root, "data"),
      "--extensions-dir=" + path.join(root, "ext"),
    ],
  });
} finally {
  process.chdir(dir);
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
}
