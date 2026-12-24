import crypto from "node:crypto";

/** Strip // and /* *\/ comments and trailing commas so JSONC can be parsed. */
export function parseJsonc(text: string): unknown {
  let out = "";
  let i = 0;
  let inString = false;
  let quote = "";
  while (i < text.length) {
    const c = text[i] ?? "";
    const next = text[i + 1] ?? "";
    if (inString) {
      out += c;
      if (c === "\\") {
        out += next;
        i += 2;
        continue;
      }
      if (c === quote) inString = false;
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      inString = true;
      quote = c;
      out += c;
      i++;
      continue;
    }
    if (c === "/" && next === "/") {
      i += 2;
      while (i < text.length && text[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && next === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    out += c;
    i++;
  }
  out = out.replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(out) as unknown;
}

export function sha1Short(text: string): string {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 10);
}

/**
 * Claude Code `@path` imports. Code spans and fenced blocks are ignored.
 * https://code.claude.com/docs/en/memory
 */
export function markdownImports(text: string): { path: string; line: number }[] {
  const stripped = stripMarkdownCode(text);
  const lines = stripped.split(/\r?\n/);
  const found: { path: string; line: number }[] = [];
  lines.forEach((line, idx) => {
    const re = /(?:^|[\s(])@([^\s`]+)/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(line))) {
      const raw = match[1] ?? "";
      const cleaned = raw.replace(/[),.;:]+$/, "");
      if (cleaned.length === 0) continue;
      found.push({ path: cleaned, line: idx + 1 });
    }
  });
  return found;
}

export function stripMarkdownCode(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, " "))
    .replace(/`[^`\n]*`/g, (span) => " ".repeat(span.length));
}

export function mentionsPath(text: string, needle: string): boolean {
  return text.includes(needle);
}

const RULE_RE =
  /\b(never|always|must|do not|don't|only|required|forbidden|jamais|toujours)\b/i;

export function normalizedLines(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim().toLowerCase();
    line = line.replace(/[`*_>#\-\[\]()]/g, "");
    line = line.replace(/\s+/g, " ").trim();
    if (line.length >= 4) out.add(line);
  }
  return out;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  let inter = 0;
  for (const item of a) if (b.has(item)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 1 : inter / union;
}

export function rulesOnlyIn(source: Set<string>, other: Set<string>): string[] {
  const out: string[] = [];
  for (const line of source) {
    if (!other.has(line) && RULE_RE.test(line)) out.push(line);
  }
  return out.sort().slice(0, 12);
}

export function looksIntentional(text: string): boolean {
  // A bare "intentionally" is ordinary prose (deno CLAUDE.md). Only a stated
  // decision to keep agent files different should silence a parity finding.
  return /intentional(?:ly)?\s+(?:different|agent-specific|split|diverge)|agent-specific|preserve .{0,40}difference/i.test(
    text,
  );
}

/**
 * Server names from a small subset of TOML: [mcp_servers.name] and
 * [mcp_servers."name"]. Codex project MCP lives in .codex/config.toml.
 * https://learn.chatgpt.com/docs/config-file/config-reference
 */
export function tomlMcpServers(text: string): string[] {
  const names = new Set<string>();
  const header = /^\s*\[mcp_servers\.(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))\]/gm;
  let match: RegExpExecArray | null;
  while ((match = header.exec(text))) {
    const name = match[1] ?? match[2] ?? match[3];
    if (name) names.add(name);
  }
  return [...names].sort();
}

export function tomlInteger(text: string, key: string): number | null {
  const re = new RegExp(`^\\s*${key}\\s*=\\s*(\\d+)\\s*$`, "m");
  const match = re.exec(text);
  if (!match?.[1]) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

export function tomlStringArray(text: string, key: string): string[] | null {
  const re = new RegExp(`^\\s*${key}\\s*=\\s*\\[([^\\]]*)\\]`, "m");
  const match = re.exec(text);
  if (!match) return null;
  const body = match[1] ?? "";
  const values: string[] = [];
  const item = /"([^"]*)"|'([^']*)'/g;
  let m: RegExpExecArray | null;
  while ((m = item.exec(body))) values.push(m[1] ?? m[2] ?? "");
  return values;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

export function jsonMcpServers(value: unknown, keys: string[]): string[] {
  const root = asRecord(value);
  if (!root) return [];
  for (const key of keys) {
    const block = asRecord(root[key]);
    if (block) return Object.keys(block).sort();
  }
  return [];
}

/**
 * OpenCode accepts both the v1 flat `mcp.<name>` map and the v2 `mcp.servers` map.
 * https://opencode.ai/docs/mcp-servers/
 * https://opencode.ai/docs/migrate-v1/
 */
export function openCodeMcpServers(value: unknown): string[] {
  const root = asRecord(value);
  if (!root) return [];
  const mcp = asRecord(root.mcp);
  if (!mcp) return [];
  const nested = asRecord(mcp.servers);
  if (nested) return Object.keys(nested).sort();
  return Object.keys(mcp)
    .filter((key) => key !== "timeout" && key !== "servers")
    .sort();
}

export function geminiContextFileNames(value: unknown): string[] | null {
  const root = asRecord(value);
  if (!root) return null;
  const context = asRecord(root.context);
  const fileName = context?.fileName ?? root.contextFileName;
  if (typeof fileName === "string" && fileName.trim()) return [fileName.trim()];
  if (Array.isArray(fileName)) {
    return fileName.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  }
  return null;
}
