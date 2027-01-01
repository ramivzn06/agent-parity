import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { findSecrets } from "./secrets.js";
import { lexists } from "./fsutil.js";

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

function snapshot(root: string, file: string): string | null {
  let abs = root;
  for (const part of file.split("/")) {
    abs = path.join(abs, part);
    try {
      const stat = fs.lstatSync(abs);
      if (stat.isSymbolicLink() || (!stat.isDirectory() && !stat.isFile()) || (stat.isFile() && stat.nlink > 1))
        throw new Error(`Refusing linked or special MCP destination: ${file}`);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
  }
  return fs.readFileSync(abs, "utf8");
}

function readJsonObject(text: string, file: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const obj = value as Record<string, unknown>;
      for (const key of ["mcpServers", "servers", "mcp"]) {
        const block = obj[key];
        if (key in obj && (!block || typeof block !== "object" || Array.isArray(block))) throw new Error();
      }
      return obj;
    }
  } catch {}
  throw new Error(
    `Cannot safely merge ${file}. Expected strict JSON objects. Merge comments or trailing commas manually.`,
  );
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

// Fields copied verbatim can still carry credentials, even without env or headers.
// Do not echo the offending argument or URL in errors or previews.
function inlineCredential(server: McpServerPublic): boolean {
  const values = server.url ? [server.url] : [server.command ?? "", ...server.args];
  const text = values
    .map((value) => {
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    })
    .join(" ");
  if (/[a-z][a-z0-9+.-]*:\/\/[^/\s?#]+@/i.test(text)) return true;
  // A fallback such as ${TOKEN:-literal} is deliberately not a simple reference.
  const reference = /^(?:\$\{(?:env:|input:)?[\w.-]+\}|\{env:[\w.-]+\}|\$[A-Za-z_][A-Za-z0-9_]*)$/;
  const assignment =
    /(?:^|[\s?&#;'"=]|--)(?:[\w.-]+[-_])?(?:(?:access|refresh|bearer)?token|(?:client)?secret|password|passwd|api[-_]?key|key|auth(?:orization)?|sig(?:nature)?|cookie|basic|bearer)(?:\s*[:=]\s*|\s+)(?:(?:bearer|basic)\s+)?([^\s&#;]+)/gi;
  for (const match of text.matchAll(assignment)) {
    if (match[1] && !reference.test(match[1])) return true;
  }
  return false;
}

export function planMcpSync(root: string, scan: ScanResult, from: AgentId, agents: AgentId[]): McpSyncPlan[] {
  const source = sourceForAgent(scan, from);
  if (!source) {
    const invalid = scan.mcp.find((item) => item.agents.includes(from) && item.parseError !== null);
    if (invalid) throw new Error(`Cannot read MCP source ${invalid.file}. Check its syntax.`);
    return [];
  }
  const incoming = [...detailsByName(source).values()];
  if (!incoming.length) return [];
  const detected = new Set(
    findSecrets({ ...scan, mcp: [source] })
      .filter((hit) => /^(command|args|url|httpUrl|http_url)(?:\[|$)/.test(hit.field))
      .map((hit) => hit.server),
  );
  const plans: McpSyncPlan[] = [];
  const seenFiles = new Set<string>();
  for (const agent of agents) {
    if (agent === from) continue;
    const dest =
      agent === "opencode" && !lexists(path.join(root, "opencode.json")) && lexists(path.join(root, "opencode.jsonc"))
        ? { file: "opencode.jsonc", kind: "opencode" as const }
        : MCP_DEST[agent];
    if (!dest) continue;
    if (source.file === dest.file || seenFiles.has(dest.file)) continue;
    seenFiles.add(dest.file);
    const previousText = snapshot(root, dest.file);
    const existingNames = new Set(sourceForAgent(scan, agent)?.servers ?? []);
    const missing = incoming.filter((server) => !existingNames.has(server.name));
    const skipped = incoming.filter((server) => existingNames.has(server.name)).map((server) => server.name);
    if (missing.length === 0 && previousText !== null) {
      plans.push({ agent, file: dest.file, added: [], skipped, nextText: previousText, previousText });
      continue;
    }
    if (!missing.length) continue;
    if (missing.some((server) => !server.url && !server.command))
      throw new Error(`Cannot copy an MCP server without a command or URL from ${source.file}.`);
    if (missing.some((server) => detected.has(server.name) || inlineCredential(server)))
      throw new Error(
        `Refusing to copy possible inline credentials from ${source.file}. Remove literals from commands, arguments and URLs before syncing.`,
      );
    const nextText = renderDest(dest.kind, dest.file, previousText, missing);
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
): string {
  switch (kind) {
    case "mcpServers": {
      const current = previousText === null ? {} : readJsonObject(previousText, file);
      const merged = mergeNamed(
        current.mcpServers && typeof current.mcpServers === "object"
          ? (current.mcpServers as Record<string, unknown>)
          : undefined,
        jsonServersFromClaude(missing),
      );
      return `${JSON.stringify({ ...current, mcpServers: merged }, null, 2)}\n`;
    }
    case "vscode": {
      const current = previousText === null ? {} : readJsonObject(previousText, file);
      const merged = mergeNamed(
        current.servers && typeof current.servers === "object"
          ? (current.servers as Record<string, unknown>)
          : undefined,
        vscodeServers(missing),
      );
      return `${JSON.stringify({ ...current, servers: merged }, null, 2)}\n`;
    }
    case "opencode": {
      const current = previousText === null ? {} : readJsonObject(previousText, file);
      const mcp =
        current.mcp && typeof current.mcp === "object" && !Array.isArray(current.mcp)
          ? (current.mcp as Record<string, unknown>)
          : {};
      if (!Object.hasOwn(mcp, "servers") && Object.keys(mcp).some((key) => key !== "timeout")) {
        return `${JSON.stringify({ ...current, mcp: mergeNamed(mcp, openCodeServers(missing)) }, null, 2)}\n`;
      }
      if ("servers" in mcp && (!mcp.servers || typeof mcp.servers !== "object" || Array.isArray(mcp.servers)))
        throw new Error(`Cannot safely merge ${file}. Expected an object at mcp.servers.`);
      const servers =
        mcp.servers && typeof mcp.servers === "object" && !Array.isArray(mcp.servers)
          ? (mcp.servers as Record<string, unknown>)
          : {};
      return `${JSON.stringify({ ...current, mcp: { ...mcp, servers: mergeNamed(servers, openCodeServers(missing)) } }, null, 2)}\n`;
    }
    case "gemini": {
      const current = previousText === null ? {} : readJsonObject(previousText, file);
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
}

export function renderMcpSync(plans: McpSyncPlan[]): string {
  if (plans.length === 0) return "No MCP changes. Check the source config and selected destinations.\n";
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

/** Stage all bytes before init. Each replacement is atomic, not the entire batch. */
export function applyMcpSync(root: string, plans: McpSyncPlan[], beforeCommit?: () => void): string[] {
  const log: string[] = [];
  const staged: { plan: McpSyncPlan; abs: string; temp: string }[] = [];
  function validate(plan: McpSyncPlan) {
    if (snapshot(root, plan.file) !== plan.previousText) throw new Error(`MCP destination changed: ${plan.file}`);
  }
  try {
    for (const plan of plans) {
      if (!plan.added.length) {
        log.push(`skip ${plan.file}: already in sync`);
        continue;
      }
      validate(plan);
      const abs = path.join(root, plan.file);
      if (plan.previousText !== null) fs.accessSync(abs, fs.constants.W_OK);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      const temp = abs + "." + randomUUID() + ".tmp";
      const fd = fs.openSync(temp, "wx", 0o600);
      staged.push({ plan, abs, temp });
      try {
        fs.writeFileSync(fd, plan.nextText);
        if (plan.previousText !== null) fs.fchmodSync(fd, fs.statSync(abs).mode & 0o777);
      } finally {
        fs.closeSync(fd);
      }
    }
    for (const { plan } of staged) validate(plan);
    if (staged.length) beforeCommit?.();
    for (const { plan, abs, temp } of staged) {
      validate(plan);
      // A hard link creates a new file without replacing a concurrent writer.
      if (plan.previousText === null) fs.linkSync(temp, abs);
      else fs.renameSync(temp, abs);
      log.push(`wrote ${plan.file}: added ${plan.added.join(", ")}`);
    }
    return log;
  } finally {
    for (const { temp } of staged) fs.rmSync(temp, { force: true });
  }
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
