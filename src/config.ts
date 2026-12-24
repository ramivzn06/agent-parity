import path from "node:path";
import { isFile, readText } from "./fsutil.js";
import { parseJsonc } from "./parse.js";
import type { AgentId, FailOn, Severity } from "./types.js";
import { ALL_AGENT_IDS } from "./types.js";

export interface FileConfig {
  agents?: AgentId[];
  failOn?: FailOn;
  ignore?: string[];
  /** INS12 budget. Default 8000 tokens, estimated as UTF-8 bytes / 4. */
  instructionTokenBudget?: number;
  severity?: Record<string, Severity | "off">;
}

function asConfig(raw: Record<string, unknown>): FileConfig {
  const config: FileConfig = {};
  if (Array.isArray(raw.agents)) {
    config.agents = raw.agents.filter(
      (item): item is AgentId => typeof item === "string" && (ALL_AGENT_IDS as readonly string[]).includes(item),
    );
  }
  if (raw.failOn === "error" || raw.failOn === "warn" || raw.failOn === "none") {
    config.failOn = raw.failOn;
  }
  if (Array.isArray(raw.ignore)) {
    config.ignore = raw.ignore.filter((item): item is string => typeof item === "string");
  }
  if (typeof raw.instructionTokenBudget === "number" && Number.isFinite(raw.instructionTokenBudget)) {
    config.instructionTokenBudget = Math.max(1, Math.floor(raw.instructionTokenBudget));
  }
  if (raw.severity && typeof raw.severity === "object" && !Array.isArray(raw.severity)) {
    const severity: Record<string, Severity | "off"> = {};
    for (const [key, value] of Object.entries(raw.severity as Record<string, unknown>)) {
      if (value === "error" || value === "warn" || value === "info" || value === "off") severity[key] = value;
    }
    config.severity = severity;
  }
  return config;
}

function readConfigFile(file: string, label: string): FileConfig {
  let parsed: unknown;
  try {
    parsed = parseJsonc(readText(file) ?? "{}");
  } catch (err) {
    const message = err instanceof Error ? err.message : "parse error";
    throw new Error(`Could not parse ${label}: ${message}`);
  }
  if (!parsed || typeof parsed !== "object") return {};
  return asConfig(parsed as Record<string, unknown>);
}

export function loadConfig(root: string): FileConfig {
  const file = path.join(root, "agent-parity.config.json");
  if (isFile(file)) return readConfigFile(file, "agent-parity.config.json");
  const pkg = path.join(root, "package.json");
  if (!isFile(pkg)) return {};
  try {
    const parsed = JSON.parse(readText(pkg) ?? "{}") as { "agent-parity"?: unknown };
    if (!parsed["agent-parity"] || typeof parsed["agent-parity"] !== "object") return {};
    return asConfig(parsed["agent-parity"] as Record<string, unknown>);
  } catch (err) {
    const message = err instanceof Error ? err.message : "parse error";
    throw new Error(`Could not parse package.json agent-parity config: ${message}`);
  }
}
