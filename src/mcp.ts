import fs from "node:fs";
import path from "node:path";
import { isFile, lexists, readText } from "./fsutil.js";
import { parseJsonc } from "./parse.js";
import type { AgentId, McpServerPublic, McpSource, ScanResult } from "./types.js";
import { AGENT_IDS } from "./types.js";

export const MCP_DEST: Partial<
  Record<AgentId, { file: string; kind: "mcpServers" | "vscode" | "opencode" | "toml" | "gemini" }>
> = {
  claude: { file: ".mcp.json", kind: "mcpServers" },
  copilot: { file: ".mcp.json", kind: "mcpServers" },
  cursor: { file: ".cursor/mcp.json", kind: "mcpServers" },
  gemini: { file: ".gemini/settings.json", kind: "gemini" },
  opencode: { file: "opencode.json", kind: "opencode" },
  windsurf: { file: ".devin/mcp_config.json", kind: "mcpServers" },
  codex: { file: ".codex/config.toml", kind: "toml" },
  kiro: { file: ".kiro/settings/mcp.json", kind: "mcpServers" },
};

export function endpointKey(server: McpServerPublic): string {
  if (server.url) return `url:${server.url}`;
  return `cmd:${server.command ?? ""} ${server.args.join(" ")}`.trim();
}

export function sourceForAgent(scan: ScanResult, agent: AgentId): McpSource | undefined {
  return scan.mcp.find((source) => source.parseError === null && source.agents.includes(agent));
}

export function detailsByName(source: McpSource | undefined): Map<string, McpServerPublic> {
  const map = new Map<string, McpServerPublic>();
  if (!source) return map;
  for (const detail of source.details) map.set(detail.name, detail);
  for (const name of source.servers) {
    if (!map.has(name)) map.set(name, { name, command: null, args: [], url: null, type: null });
  }
  return map;
}

function jsonServersFromClaude(servers: McpServerPublic[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const server of servers) {
    if (server.url) {
      out[server.name] = { type: server.type === "sse" ? "sse" : "http", url: server.url };
    } else {
      const entry: Record<string, unknown> = { command: server.command ?? "" };
      if (server.args.length > 0) entry.args = server.args;
      out[server.name] = entry;
    }
  }
  return out;
}

function vscodeServers(servers: McpServerPublic[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const server of servers) {
    if (server.url) out[server.name] = { type: "http", url: server.url };
    else out[server.name] = { type: "stdio", command: server.command ?? "", args: server.args };
  }
  return out;
}

function openCodeServers(servers: McpServerPublic[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const server of servers) {
    if (server.url) out[server.name] = { type: "remote", url: server.url };
    else out[server.name] = { type: "local", command: [server.command ?? "", ...server.args].filter(Boolean) };
  }
  return out;
}

function tomlBlock(server: McpServerPublic): string {
  const lines = [`[mcp_servers.${tomlKey(server.name)}]`];
  if (server.url) lines.push(`url = ${JSON.stringify(server.url)}`);
  else {
    lines.push(`command = ${JSON.stringify(server.command ?? "")}`);
    if (server.args.length > 0) lines.push(`args = [${server.args.map((arg) => JSON.stringify(arg)).join(", ")}]`);
  }
  return `${lines.join("\n")}\n`;
}

function tomlKey(name: string): string {
  return /^[A-Za-z0-9_-]+$/.test(name) ? name : JSON.stringify(name);
}

function readJsonObject(abs: string): Record<string, unknown> {
  if (!isFile(abs)) return {};
  try {
    const parsed = parseJsonc(readText(abs) ?? "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
  return {};
}

function mergeNamed(
  existing: Record<string, unknown> | undefined,
  incoming: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(existing ?? {}) };
  for (const [name, value] of Object.entries(incoming)) {
    if (name in out) continue;
    out[name] = value;
  }
  return out;
}

export interface McpSyncPlan {
  agent: AgentId;
  file: string;
  added: string[];
  skipped: string[];
  nextText: string;
  previousText: string | null;
}

export function planMcpSync(root: string, scan: ScanResult, from: AgentId, agents: AgentId[]): McpSyncPlan[] {
  const source = sourceForAgent(scan, from);
  if (!source) return [];
  const incoming = [...detailsByName(source).values()];
  const plans: McpSyncPlan[] = [];
  const seenFiles = new Set<string>();
  for (const agent of agents) {
    if (agent === from) continue;
    const dest = MCP_DEST[agent];
    if (!dest) continue;
    if (seenFiles.has(dest.file)) continue;
    seenFiles.add(dest.file);
    const abs = path.join(root, dest.file);
    const previousText = isFile(abs) ? (readText(abs) ?? "") : null;
    const existingNames = new Set(sourceForAgent(scan, agent)?.servers ?? []);
    const missing = incoming.filter((server) => !existingNames.has(server.name));
    const skipped = incoming.filter((server) => existingNames.has(server.name)).map((server) => server.name);
    if (missing.length === 0 && previousText !== null) {
      plans.push({ agent, file: dest.file, added: [], skipped, nextText: previousText, previousText });
      continue;
    }
    const nextText = renderDest(dest.kind, dest.file, previousText, missing, abs);
    plans.push({
      agent,
      file: dest.file,
      added: missing.map((server) => server.name),
      skipped,
      nextText,
      previousText,
    });
  }
  return plans;
}

function renderDest(
  kind: "mcpServers" | "vscode" | "opencode" | "toml" | "gemini",
  file: string,
  previousText: string | null,
  missing: McpServerPublic[],
  abs: string,
): string {
  switch (kind) {
    case "mcpServers": {
      const current = previousText === null ? {} : readJsonObject(abs);
      const merged = mergeNamed(
        current.mcpServers && typeof current.mcpServers === "object"
          ? (current.mcpServers as Record<string, unknown>)
          : undefined,
        jsonServersFromClaude(missing),
      );
      return `${JSON.stringify({ ...current, mcpServers: merged }, null, 2)}\n`;
    }
    case "vscode": {
      const current = previousText === null ? {} : readJsonObject(abs);
      const merged = mergeNamed(
        current.servers && typeof current.servers === "object"
          ? (current.servers as Record<string, unknown>)
          : undefined,
        vscodeServers(missing),
      );
      return `${JSON.stringify({ ...current, servers: merged }, null, 2)}\n`;
    }
    case "opencode": {
      const current = previousText === null ? {} : readJsonObject(abs);
      const mcp =
        current.mcp && typeof current.mcp === "object" && !Array.isArray(current.mcp)
          ? (current.mcp as Record<string, unknown>)
          : {};
      const servers =
        mcp.servers && typeof mcp.servers === "object" && !Array.isArray(mcp.servers)
          ? (mcp.servers as Record<string, unknown>)
          : {};
      return `${JSON.stringify({ ...current, mcp: { ...mcp, servers: mergeNamed(servers, openCodeServers(missing)) } }, null, 2)}\n`;
    }
    case "gemini": {
      const current = previousText === null ? {} : readJsonObject(abs);
      const existing =
        current.mcpServers && typeof current.mcpServers === "object"
          ? (current.mcpServers as Record<string, unknown>)
          : {};
      return `${JSON.stringify({ ...current, mcpServers: mergeNamed(existing, jsonServersFromClaude(missing)) }, null, 2)}\n`;
    }
    case "toml": {
      const prefix = previousText && previousText.trim().length > 0 ? `${previousText.replace(/\s*$/, "")}\n\n` : "";
      return `${prefix}${missing.map(tomlBlock).join("\n")}`;
    }
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
  void file;
}

export function renderMcpSync(plans: McpSyncPlan[]): string {
  if (plans.length === 0) return "No MCP source config found for --from.\n";
  const lines: string[] = [];
  for (const plan of plans) {
    if (plan.added.length === 0) {
      lines.push(`skip ${plan.file}: already has ${plan.skipped.join(", ") || "no servers to add"}`);
      continue;
    }
    lines.push(`# ${plan.file} add ${plan.added.join(", ")}`);
    lines.push(`--- ${plan.previousText === null ? "/dev/null" : `a/${plan.file}`}`);
    lines.push(`+++ b/${plan.file}`);
    lines.push(`+ servers: ${plan.added.join(", ")} (command, args, and url only; env and headers are not copied)`);
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

export function applyMcpSync(root: string, plans: McpSyncPlan[]): string[] {
  const log: string[] = [];
  for (const plan of plans) {
    if (plan.added.length === 0) {
      log.push(`skip ${plan.file}: already in sync`);
      continue;
    }
    const abs = path.join(root, plan.file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, plan.nextText);
    log.push(`wrote ${plan.file}: added ${plan.added.join(", ")}`);
  }
  return log;
}

export function parseFromAgent(value: string): AgentId {
  if ((AGENT_IDS as readonly string[]).includes(value)) return value as AgentId;
  throw new Error(`Unknown --from ${value}. Use: ${AGENT_IDS.join(",")}`);
}

export function destExists(root: string, agent: AgentId): boolean {
  const dest = MCP_DEST[agent];
  if (!dest) return false;
  return lexists(path.join(root, dest.file));
}
