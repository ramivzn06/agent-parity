import path from "node:path";
import { isFile, readText } from "./fsutil.js";
import { parseJsonc } from "./parse.js";
import { AGENT_IDS } from "./types.js";
export function loadConfig(root) {
    const file = path.join(root, "agent-parity.config.json");
    if (!isFile(file))
        return {};
    let parsed;
    try {
        parsed = parseJsonc(readText(file) ?? "{}");
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "parse error";
        throw new Error(`Could not parse agent-parity.config.json: ${message}`);
    }
    if (!parsed || typeof parsed !== "object")
        return {};
    const raw = parsed;
    const config = {};
    if (Array.isArray(raw.agents)) {
        config.agents = raw.agents.filter((item) => typeof item === "string" && AGENT_IDS.includes(item));
    }
    if (raw.failOn === "error" || raw.failOn === "warn" || raw.failOn === "none") {
        config.failOn = raw.failOn;
    }
    if (Array.isArray(raw.ignore)) {
        config.ignore = raw.ignore.filter((item) => typeof item === "string");
    }
    return config;
}
//# sourceMappingURL=config.js.map