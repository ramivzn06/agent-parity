import fs from "node:fs";
import path from "node:path";
import { isDir, isFile, readText } from "./fsutil.js";
import { parseJsonc } from "./parse.js";
import type { AgentId, Finding, ScanResult } from "./types.js";

export type ExtensionKind = "command" | "subagent" | "hook" | "prompt";

export interface ExtensionRecord {
  kind: ExtensionKind;
  rel: string;
  agents: AgentId[];
  docs: string;
}

function listFiles(root: string, relDir: string, pred: (name: string) => boolean): string[] {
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
      else if (entry.isFile() && pred(entry.name)) out.push(path.relative(root, child).split(path.sep).join("/"));
    }
  };
  walk(abs);
  return out.sort();
}

function hasHooksObject(root: string, rel: string): boolean {
  const abs = path.join(root, rel);
  if (!isFile(abs)) return false;
  try {
    const parsed = parseJsonc(readText(abs) ?? "{}");
    return Boolean(parsed && typeof parsed === "object" && "hooks" in (parsed as Record<string, unknown>));
  } catch {
    return false;
  }
}

export function discoverExtensions(root: string): ExtensionRecord[] {
  const out: ExtensionRecord[] = [];
  const add = (kind: ExtensionKind, files: string[], agents: AgentId[], docs: string) => {
    for (const rel of files) out.push({ kind, rel, agents, docs });
  };

  // Claude Code project commands still load from .claude/commands. https://code.claude.com/docs/en/skills
  add(
    "command",
    listFiles(root, ".claude/commands", (name) => name.endsWith(".md")),
    ["claude"],
    "https://code.claude.com/docs/en/skills",
  );
  // Project subagents. https://code.claude.com/docs/en/sub-agents
  add(
    "subagent",
    listFiles(root, ".claude/agents", (name) => name.endsWith(".md")),
    ["claude", "cursor"],
    "https://code.claude.com/docs/en/sub-agents",
  );
  if (hasHooksObject(root, ".claude/settings.json")) {
    out.push({
      kind: "hook",
      rel: ".claude/settings.json",
      agents: ["claude"],
      docs: "https://code.claude.com/docs/en/hooks",
    });
  }

  // Cursor project subagents. Compatibility also reads .claude/agents.
  // https://cursor.com/docs/subagents
  add(
    "subagent",
    listFiles(root, ".cursor/agents", (name) => name.endsWith(".md")),
    ["cursor"],
    "https://cursor.com/docs/subagents",
  );
  if (isFile(path.join(root, ".cursor/hooks.json"))) {
    out.push({
      kind: "hook",
      rel: ".cursor/hooks.json",
      agents: ["cursor"],
      docs: "https://cursor.com/docs/hooks",
    });
  }

  // Copilot custom agents. https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/create-custom-agents
  add(
    "subagent",
    listFiles(root, ".github/agents", (name) => name.endsWith(".md")),
    ["copilot"],
    "https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/create-custom-agents",
  );
  // Copilot prompt files. https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-files
  add(
    "prompt",
    listFiles(root, ".github/prompts", (name) => name.endsWith(".prompt.md")),
    ["copilot"],
    "https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-files",
  );

  // Gemini CLI project commands and hooks.
  add(
    "command",
    listFiles(root, ".gemini/commands", (name) => name.endsWith(".toml")),
    ["gemini"],
    "https://geminicli.com/docs/cli/custom-commands/",
  );
  if (hasHooksObject(root, ".gemini/settings.json")) {
    out.push({
      kind: "hook",
      rel: ".gemini/settings.json",
      agents: ["gemini"],
      docs: "https://geminicli.com/docs/hooks/",
    });
  }

  // OpenCode commands and agents.
  add(
    "command",
    listFiles(root, ".opencode/commands", (name) => name.endsWith(".md")),
    ["opencode"],
    "https://opencode.ai/docs/commands/",
  );
  add(
    "command",
    listFiles(root, ".opencode/command", (name) => name.endsWith(".md")),
    ["opencode"],
    "https://opencode.ai/docs/commands/",
  );
  add(
    "subagent",
    listFiles(root, ".opencode/agents", (name) => name.endsWith(".md")),
    ["opencode"],
    "https://opencode.ai/docs/agents/",
  );

  return out;
}

export function checkExtensions(scan: ScanResult): Finding[] {
  const records = discoverExtensions(scan.root);
  const onlyOne = records.filter((record) => record.agents.length === 1);
  if (onlyOne.length === 0) return [];
  const sample = onlyOne[0];
  if (!sample) return [];
  return [
    {
      id: "EXT01",
      severity: "info",
      file: sample.rel,
      agents_affected: [...new Set(onlyOne.flatMap((record) => record.agents))],
      message: `${onlyOne.length} project command, subagent, hook, or prompt ${onlyOne.length === 1 ? "file is" : "files are"} loaded by only one agent: ${onlyOne
        .slice(0, 6)
        .map((record) => record.rel)
        .join(", ")}${onlyOne.length > 6 ? ", …" : ""}.`,
      fix: { kind: "manual", diff: "" },
    },
  ];
}
