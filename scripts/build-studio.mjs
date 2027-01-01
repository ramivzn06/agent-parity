import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { studioHtml } from "../dist/studio-ui.js";
import { analyze } from "../dist/report.js";
import { PROFILES } from "../dist/profiles.js";
import { optimize } from "../dist/optimize.js";
import { VERSION } from "../dist/version.js";
import { execFileSync } from "node:child_process";
const out = "public-arena/studio";
fs.mkdirSync(out, { recursive: true });
function save(name, text) {
  fs.writeFileSync(path.join(out, name), text);
}
const root = fs.mkdtempSync(path.join(os.tmpdir(), "parity-example-"));
const labels = Object.fromEntries(Object.entries(PROFILES).map(([id, a]) => [id, a.label]));
function scan() {
  const { report: r } = analyze(root, { conflicts: true });
  return {
    project: "checkout-api",
    score: r.score,
    findings: r.findings.map((f) => ({
      id: f.id,
      file: f.file,
      message: f.message,
      severity: f.severity,
      agents: f.agents_affected.map((id) => labels[id]),
      detail: f.detail,
      preview: !!f.fix && f.fix.kind !== "manual",
    })),
    agents: Object.entries(r.agents).map(([id, a]) => ({
      name: labels[id],
      instructions: a.instructions,
      skills: a.skills,
      mcp: a.mcp,
    })),
  };
}
try {
  fs.writeFileSync(path.join(root, "AGENTS.md"), "Use pnpm.\nUse snake_case for variable names.\n");
  fs.writeFileSync(path.join(root, "CLAUDE.md"), "See AGENTS.md\n");
  const before = scan(),
    preview = await optimize(root);
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "parity-home-"));
  try {
    execFileSync(process.execPath, [path.resolve("dist/cli.js"), "doctor", "--write", "--yes"], {
      cwd: root,
      env: { PATH: process.env.PATH, HOME: home, USERPROFILE: home },
    });
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
  const after = scan();
  if (
    !before.findings.some((f) => f.id === "INS02") ||
    after.findings.length ||
    !fs.readFileSync(path.join(root, "CLAUDE.md"), "utf8").includes("@AGENTS.md")
  )
    throw Error("Broken fixture");
  const data = JSON.stringify({ before, after, preview, labels, version: VERSION }, null, 2);
  if (data.includes(root) || data.includes(os.homedir() + "/")) throw Error("Fixture contains a local path");
  save("fixture.js", "export const fixture = " + data + ";\n");
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
const engine = fs.readFileSync("dist/browser-arena.js", "utf8").replace(/\/\/# sourceMappingURL=.*/g, "");
if (/\bnode:|^import /m.test(engine)) throw Error("Browser engine must stay self-contained");
save("engine.js", engine);
save("online.js", fs.readFileSync("scripts/online.mjs", "utf8"));
let html = studioHtml("web");
html = html.replace(/<style nonce="web">([\s\S]*?)<\/style>/, (_, css) => {
  save("studio.css", css);
  return '<link rel="stylesheet" href="./studio.css">';
});
html = html.replace(/<script nonce="web">([\s\S]*?)<\/script>/, (_, js) => {
  save("studio.js", 'import * as online from "./online.js";\nwindow.parityOnline=online;\n' + js);
  return '<script type="module" src="./studio.js"></script>';
});
html = html
  .replace(
    "<head>",
    `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"><meta name="referrer" content="no-referrer">`,
  )
  .replace("Local workspace", "Browser workspace")
  .replace("<title>Agent Parity Studio</title>", "<title>Agent Parity Studio · Online</title>");
save("index.html", html.replaceAll("https://ramivzn06.github.io/agent-parity/studio/tutorial.html", "./tutorial.html"));
save("logo.svg", fs.readFileSync("docs/brand/logo-light.svg", "utf8"));
