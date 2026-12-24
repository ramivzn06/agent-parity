#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "dist/cli.js");

function makeRepo(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-parity-bench-"));
  for (let i = 0; i < files; i++) {
    const skill = path.join(dir, ".agents/skills", `skill-${i}`);
    fs.mkdirSync(skill, { recursive: true });
    fs.writeFileSync(path.join(skill, "SKILL.md"), `---\nname: skill-${i}\ndescription: bench\n---\n\nBody\n`);
  }
  fs.writeFileSync(path.join(dir, "AGENTS.md"), "Shared instructions.\n");
  fs.writeFileSync(path.join(dir, "CLAUDE.md"), "@AGENTS.md\n");
  return dir;
}

function timeScan(dir) {
  const start = process.hrtime.bigint();
  const result = spawnSync(process.execPath, [cli, dir, "--fail-on", "none"], { encoding: "utf8" });
  const ms = Number(process.hrtime.bigint() - start) / 1e6;
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(result.stderr || "scan failed");
  }
  return ms;
}

const sizes = [10, 100, 400];
for (const size of sizes) {
  const dir = makeRepo(size);
  const samples = [];
  for (let i = 0; i < 5; i++) samples.push(timeScan(dir));
  samples.sort((a, b) => a - b);
  const median = samples[Math.floor(samples.length / 2)];
  console.log(`${size} skills  median ${median.toFixed(1)} ms  samples ${samples.map((n) => n.toFixed(1)).join(", ")}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
