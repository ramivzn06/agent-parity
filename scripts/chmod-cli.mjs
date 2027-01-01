import fs from "node:fs";

fs.chmodSync("dist/cli.js", 0o755);

// Keep the example outside the source tree scanned by agent-parity itself.
fs.mkdirSync("dist/demo", { recursive: true });
fs.writeFileSync("dist/demo/AGENTS.md", "Always use pnpm.\nRun pnpm test before opening a PR.\n");
fs.writeFileSync("dist/demo/CLAUDE.md", "See AGENTS.md for project instructions.\nNever use pnpm.\n");
