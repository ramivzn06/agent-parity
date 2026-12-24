import path from "node:path";
import { isFile, readText } from "./fsutil.js";
import { parseJsonc } from "./parse.js";
import { ALL_AGENT_IDS } from "./types.js";
function asConfig(raw) {
    const config = {};
    if (Array.isArray(raw.agents)) {
        config.agents = raw.agents.filter((item) => typeof item === "string" && ALL_AGENT_IDS.includes(item));
    }
    if (raw.failOn === "error" || raw.failOn === "warn" || raw.failOn === "none") {
        config.failOn = raw.failOn;
    }
    if (Array.isArray(raw.ignore)) {
        config.ignore = raw.ignore.filter((item) => typeof item === "string");
    }
    if (typeof raw.instructionTokenBudget === "number" && Number.isFinite(raw.instructionTokenBudget)) {
        config.instructionTokenBudget = Math.max(1, Math.floor(raw.instructionTokenBudget));
    }
    if (raw.severity && typeof raw.severity === "object" && !Array.isArray(raw.severity)) {
        const severity = {};
        for (const [key, value] of Object.entries(raw.severity)) {
            if (value === "error" || value === "warn" || value === "info" || value === "off")
                severity[key] = value;
        }
        config.severity = severity;
    }
    return config;
}
function readConfigFile(file, label) {
    let parsed;
    try {
        parsed = parseJsonc(readText(file) ?? "{}");
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "parse error";
        throw new Error(`Could not parse ${label}: ${message}`);
    }
    if (!parsed || typeof parsed !== "object")
        return {};
    return asConfig(parsed);
}
export function loadConfig(root) {
    const file = path.join(root, "agent-parity.config.json");
    if (isFile(file))
        return readConfigFile(file, "agent-parity.config.json");
    const pkg = path.join(root, "package.json");
    if (!isFile(pkg))
        return {};
    try {
        const parsed = JSON.parse(readText(pkg) ?? "{}");
        if (!parsed["agent-parity"] || typeof parsed["agent-parity"] !== "object")
            return {};
        return asConfig(parsed["agent-parity"]);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "parse error";
        throw new Error(`Could not parse package.json agent-parity config: ${message}`);
    }
}
//# sourceMappingURL=config.js.map