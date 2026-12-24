import fs from "node:fs";
import path from "node:path";
import { isDir, isFile, lexists, readText } from "./fsutil.js";
import type { AgentId, ExtendedAgentId } from "./types.js";
import { EXTENDED_AGENT_IDS } from "./types.js";

export interface ExtendedHit {
  agent: ExtendedAgentId;
  files: string[];
  docs: string;
}

function listMd(root: string, relDir: string): string[] {
  const abs = path.join(root, relDir);
  if (!isDir(abs)) return [];
  const out: string[] = [];
  const walk = (dir: string) => {
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const child = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(child);
      else if (entry.isFile() && (entry.name.endsWith(".md") || entry.name.endsWith(".txt"))) {
        out.push(path.relative(root, child).split(path.sep).join("/"));
      }
    }
  };
  walk(abs);
  return out.sort();
}

/** Unique project files that turn an extended agent on. Shared names such as AGENTS.md do not. */
export function detectExtendedAgents(root: string): ExtendedAgentId[] {
  const found: ExtendedAgentId[] = [];
  if (lexists(path.join(root, ".clinerules")) || isDir(path.join(root, ".cline"))) found.push("cline");
  if (isDir(path.join(root, ".roo")) || lexists(path.join(root, ".roorules"))) found.push("roo");
  if (isDir(path.join(root, ".kiro"))) found.push("kiro");
  // `.rules` is Zed's first compatibility instruction file. https://zed.dev/docs/ai/instructions
  if (lexists(path.join(root, ".rules"))) found.push("zed");
  if (isDir(path.join(root, ".junie"))) found.push("junie");
  // Amp and Jules have no unique repository file. They appear only with --agents.
  return found;
}

export function isExtendedAgent(agent: AgentId): agent is ExtendedAgentId {
  return (EXTENDED_AGENT_IDS as readonly string[]).includes(agent);
}

function zedFirstFile(root: string): string | null {
  // First match wins. https://zed.dev/docs/ai/instructions
  const order = [
    ".rules",
    ".cursorrules",
    ".windsurfrules",
    ".clinerules",
    ".github/copilot-instructions.md",
    "AGENT.md",
    "AGENTS.md",
    "CLAUDE.md",
    "GEMINI.md",
  ];
  for (const rel of order) {
    if (isFile(path.join(root, rel)) || (rel === ".clinerules" && isDir(path.join(root, rel)))) return rel;
  }
  return null;
}

function junieFiles(root: string): string[] {
  if (isFile(path.join(root, ".junie/AGENTS.md"))) return [".junie/AGENTS.md"];
  const files: string[] = [];
  if (isFile(path.join(root, "AGENTS.md"))) files.push("AGENTS.md");
  if (isFile(path.join(root, ".junie/playbook.md"))) files.push(".junie/playbook.md");
  files.push(...listMd(root, ".junie/rules").filter((rel) => rel.endsWith(".md")));
  if (files.length > 0) return files;
  if (isFile(path.join(root, ".junie/guidelines.md"))) return [".junie/guidelines.md"];
  return listMd(root, ".junie/guidelines");
}

/** Instruction files an extended agent loads from this repository. */
export function extendedInstructionFiles(root: string, agent: ExtendedAgentId): string[] {
  switch (agent) {
    case "cline": {
      const files: string[] = [];
      if (isFile(path.join(root, "AGENTS.md"))) files.push("AGENTS.md");
      if (isFile(path.join(root, ".clinerules"))) files.push(".clinerules");
      files.push(...listMd(root, ".clinerules").filter((rel) => !rel.startsWith(".clinerules/skills/")));
      files.push(...listMd(root, ".cline/rules"));
      if (isFile(path.join(root, ".cursorrules"))) files.push(".cursorrules");
      if (isFile(path.join(root, ".windsurfrules"))) files.push(".windsurfrules");
      return [...new Set(files)];
    }
    case "roo": {
      const files: string[] = [];
      if (isFile(path.join(root, "AGENTS.md"))) files.push("AGENTS.md");
      else if (isFile(path.join(root, "AGENT.md"))) files.push("AGENT.md");
      const rules = listMd(root, ".roo/rules");
      if (rules.length > 0) files.push(...rules);
      else if (isFile(path.join(root, ".roorules"))) files.push(".roorules");
      return files;
    }
    case "kiro": {
      const files = listMd(root, ".kiro/steering");
      if (isFile(path.join(root, "AGENTS.md"))) files.push("AGENTS.md");
      return files;
    }
    case "zed": {
      const first = zedFirstFile(root);
      return first ? [first] : [];
    }
    case "junie":
      return junieFiles(root);
    case "amp": {
      const files: string[] = [];
      if (isFile(path.join(root, "AGENTS.md"))) files.push("AGENTS.md");
      else if (isFile(path.join(root, "AGENT.md"))) files.push("AGENT.md");
      else if (isFile(path.join(root, "CLAUDE.md"))) files.push("CLAUDE.md");
      files.push(...listMd(root, ".claude/rules"));
      return files;
    }
    case "jules":
      return isFile(path.join(root, "AGENTS.md")) ? ["AGENTS.md"] : [];
    default: {
      const exhaustive: never = agent;
      return exhaustive;
    }
  }
}

export function extendedDocs(agent: ExtendedAgentId): string {
  switch (agent) {
    case "cline":
      return "https://docs.cline.bot/customization/cline-rules";
    case "roo":
      return "https://roocodeinc.github.io/Roo-Code/features/custom-instructions/";
    case "kiro":
      return "https://kiro.dev/docs/steering/";
    case "zed":
      return "https://zed.dev/docs/ai/instructions";
    case "junie":
      return "https://junie.jetbrains.com/docs/guidelines-and-memory.html";
    case "amp":
      return "https://ampcode.com/docs/customize/agents-md";
    case "jules":
      return "https://jules.google/docs/";
    default: {
      const exhaustive: never = agent;
      return exhaustive;
    }
  }
}

export function readIfPresent(root: string, rel: string): string | null {
  return readText(path.join(root, rel));
}
