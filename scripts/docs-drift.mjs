#!/usr/bin/env node
/**
 * Fetch the official doc pages the rules depend on, normalize them, and compare
 * hashes with docs/snapshots/docs-hashes.json.
 *
 *   node scripts/docs-drift.mjs           # print changed pages
 *   node scripts/docs-drift.mjs --write   # refresh stored hashes
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshotPath = path.join(root, "docs/snapshots/docs-hashes.json");

export const DOC_PAGES = [
  { agent: "claude", url: "https://code.claude.com/docs/en/memory" },
  { agent: "claude", url: "https://code.claude.com/docs/en/skills" },
  { agent: "claude", url: "https://code.claude.com/docs/en/mcp" },
  { agent: "claude", url: "https://code.claude.com/docs/en/hooks" },
  { agent: "claude", url: "https://code.claude.com/docs/en/sub-agents" },
  { agent: "claude", url: "https://code.claude.com/docs/en/permissions" },
  { agent: "codex", url: "https://learn.chatgpt.com/docs/agent-configuration/agents-md" },
  { agent: "codex", url: "https://learn.chatgpt.com/docs/build-skills" },
  { agent: "cursor", url: "https://cursor.com/docs/rules" },
  { agent: "cursor", url: "https://cursor.com/docs/skills" },
  { agent: "cursor", url: "https://cursor.com/docs/mcp" },
  { agent: "cursor", url: "https://cursor.com/docs/hooks" },
  { agent: "cursor", url: "https://cursor.com/docs/subagents" },
  { agent: "copilot", url: "https://docs.github.com/en/copilot/reference/custom-instructions-support" },
  { agent: "gemini", url: "https://geminicli.com/docs/cli/gemini-md/" },
  { agent: "gemini", url: "https://geminicli.com/docs/cli/custom-commands/" },
  { agent: "gemini", url: "https://geminicli.com/docs/hooks/" },
  { agent: "opencode", url: "https://opencode.ai/docs/instructions/" },
  { agent: "opencode", url: "https://opencode.ai/docs/commands/" },
  { agent: "windsurf", url: "https://docs.devin.ai/cli/extensibility/rules" },
  { agent: "skills-spec", url: "https://agentskills.io/specification" },
  { agent: "cline", url: "https://docs.cline.bot/customization/cline-rules" },
  { agent: "roo", url: "https://roocodeinc.github.io/Roo-Code/features/custom-instructions/" },
  { agent: "kiro", url: "https://kiro.dev/docs/steering/" },
  { agent: "zed", url: "https://zed.dev/docs/ai/instructions" },
  { agent: "junie", url: "https://junie.jetbrains.com/docs/guidelines-and-memory.html" },
  { agent: "amp", url: "https://ampcode.com/docs/customize/agents-md" },
  { agent: "jules", url: "https://jules.google/docs/" },
];

export function normalizeDoc(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function hashDoc(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

async function fetchPage(url) {
  const response = await fetch(url, { headers: { "user-agent": "agent-parity-docs-drift" }, redirect: "follow" });
  if (!response.ok) throw new Error(`${url} -> ${response.status}`);
  return normalizeDoc(await response.text());
}

async function main() {
  const write = process.argv.includes("--write");
  const previous = fs.existsSync(snapshotPath) ? JSON.parse(fs.readFileSync(snapshotPath, "utf8")) : { pages: {} };
  const next = { checked: new Date().toISOString().slice(0, 10), pages: {} };
  const changed = [];
  for (const page of DOC_PAGES) {
    try {
      const hash = hashDoc(await fetchPage(page.url));
      next.pages[page.url] = { agent: page.agent, hash };
      const before = previous.pages?.[page.url]?.hash;
      if (before && before !== hash) changed.push(page);
      if (!before) changed.push({ ...page, fresh: true });
    } catch (err) {
      changed.push({ ...page, error: err instanceof Error ? err.message : String(err) });
    }
  }
  if (write) {
    fs.mkdirSync(path.dirname(snapshotPath), { recursive: true });
    fs.writeFileSync(snapshotPath, `${JSON.stringify(next, null, 2)}\n`);
  }
  const drifted = changed.filter((item) => !item.fresh);
  process.stdout.write(`${JSON.stringify({ changed: drifted, checked: next.checked }, null, 2)}\n`);
  if (!write && drifted.length > 0) process.exitCode = 1;
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (entry === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 2;
  });
}
