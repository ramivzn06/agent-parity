import path from "node:path";
import { isFile, readText } from "./fsutil.js";
import { parseJsonc } from "./parse.js";
import type { AgentId, FailOn } from "./types.js";
import { AGENT_IDS } from "./types.js";

export interface FileConfig {
  agents?: AgentId[];
  failOn?: FailOn;
  ignore?: string[];
  /** INS12 budget. Default 8000 tokens, estimated as UTF-8 bytes / 4. */
  instructionTokenBudget?: number;
}

export function loadConfig(root: string): FileConfig {
  const file = path.join(root, "agent-parity.config.json");
  if (!isFile(file)) return {};
  let parsed: unknown;
  try {
    parsed = parseJsonc(readText(file) ?? "{}");
  } catch (err) {
    const message = err instanceof Error ? err.message : "parse error";
    throw new Error(`Could not parse agent-parity.config.json: ${message}`);
  }
  if (!parsed || typeof parsed !== "object") return {};
  const raw = parsed as Record<string, unknown>;
  const config: FileConfig = {};
  if (Array.isArray(raw.agents)) {
    config.agents = raw.agents.filter(
      (item): item is AgentId => typeof item === "string" && (AGENT_IDS as readonly string[]).includes(item),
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
  return config;
}
