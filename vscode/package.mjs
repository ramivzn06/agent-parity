import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(dir);
const meta = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
const out = path.join(dir, meta.name + "-" + meta.version + ".vsix");
const stage = fs.mkdtempSync(path.join(os.tmpdir(), "agent-parity-vsce-"));
try {
  const dist = path.join(root, "dist");
  if (!fs.existsSync(path.join(dist, "trace.js"))) throw new Error("Run npm run build from the repository root first.");
  for (const name of ["extension.cjs", "analyze.mjs", "package.json", "README.md"])
    fs.copyFileSync(path.join(dir, name), path.join(stage, name));
  fs.copyFileSync(path.join(root, "LICENSE"), path.join(stage, "LICENSE"));
  fs.mkdirSync(path.join(stage, "dist"));
  for (const name of fs.readdirSync(dist))
    if (name.endsWith(".js") && name !== "cli.js")
      fs.copyFileSync(path.join(dist, name), path.join(stage, "dist", name));
  fs.writeFileSync(path.join(stage, "dist", "package.json"), '{"type":"module"}\n');
  fs.writeFileSync(path.join(stage, ".vscodeignore"), "**/*.map\n**/*.log\n");
  execFileSync(
    process.execPath,
    [
      process.env.npm_execpath,
      "exec",
      "--yes",
      "--package=@vscode/vsce@4.1.1",
      "--",
      "vsce",
      "package",
      "--no-dependencies",
      "--out",
      out,
    ],
    { cwd: stage, stdio: "inherit" },
  );
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}
