import fs from "node:fs";
import path from "node:path";
import { isFile, lexists, readText } from "./fsutil.js";
import { parseJsonc } from "./parse.js";
import { AGENT_IDS } from "./types.js";
export const MCP_DEST = {
    claude: { file: ".mcp.json", kind: "mcpServers" },
    copilot: { file: ".mcp.json", kind: "mcpServers" },
    cursor: { file: ".cursor/mcp.json", kind: "mcpServers" },
    gemini: { file: ".gemini/settings.json", kind: "gemini" },
    opencode: { file: "opencode.json", kind: "opencode" },
    windsurf: { file: ".devin/mcp_config.json", kind: "mcpServers" },
    codex: { file: ".codex/config.toml", kind: "toml" },
    kiro: { file: ".kiro/settings/mcp.json", kind: "mcpServers" },
};
export function endpointKey(server) {
    if (server.url)
        return `url:${server.url}`;
    return `cmd:${server.command ?? ""} ${server.args.join(" ")}`.trim();
}
export function sourceForAgent(scan, agent) {
    return scan.mcp.find((source) => source.parseError === null && source.agents.includes(agent));
}
export function detailsByName(source) {
    const map = new Map();
    if (!source)
        return map;
    for (const detail of source.details)
        map.set(detail.name, detail);
    for (const name of source.servers) {
        if (!map.has(name))
            map.set(name, { name, command: null, args: [], url: null, type: null });
    }
    return map;
}
function jsonServersFromClaude(servers) {
    const out = {};
    for (const server of servers) {
        if (server.url) {
            out[server.name] = { type: server.type === "sse" ? "sse" : "http", url: server.url };
        }
        else {
            const entry = { command: server.command ?? "" };
            if (server.args.length > 0)
                entry.args = server.args;
            out[server.name] = entry;
        }
    }
    return out;
}
function vscodeServers(servers) {
    const out = {};
    for (const server of servers) {
        if (server.url)
            out[server.name] = { type: "http", url: server.url };
        else
            out[server.name] = { type: "stdio", command: server.command ?? "", args: server.args };
    }
    return out;
}
function openCodeServers(servers) {
    const out = {};
    for (const server of servers) {
        if (server.url)
            out[server.name] = { type: "remote", url: server.url };
        else
            out[server.name] = { type: "local", command: [server.command ?? "", ...server.args].filter(Boolean) };
    }
    return out;
}
function tomlBlock(server) {
    const lines = [`[mcp_servers.${tomlKey(server.name)}]`];
    if (server.url)
        lines.push(`url = ${JSON.stringify(server.url)}`);
    else {
        lines.push(`command = ${JSON.stringify(server.command ?? "")}`);
        if (server.args.length > 0)
            lines.push(`args = [${server.args.map((arg) => JSON.stringify(arg)).join(", ")}]`);
    }
    return `${lines.join("\n")}\n`;
}
function tomlKey(name) {
    return /^[A-Za-z0-9_-]+$/.test(name) ? name : JSON.stringify(name);
}
function readJsonObject(abs) {
    if (!isFile(abs))
        return {};
    try {
        const parsed = parseJsonc(readText(abs) ?? "{}");
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
            return parsed;
    }
    catch {
        return {};
    }
    return {};
}
function mergeNamed(existing, incoming) {
    const out = { ...(existing ?? {}) };
    for (const [name, value] of Object.entries(incoming)) {
        if (name in out)
            continue;
        out[name] = value;
    }
    return out;
}
export function planMcpSync(root, scan, from, agents) {
    const source = sourceForAgent(scan, from);
    if (!source)
        return [];
    const incoming = [...detailsByName(source).values()];
    const plans = [];
    const seenFiles = new Set();
    for (const agent of agents) {
        if (agent === from)
            continue;
        const dest = MCP_DEST[agent];
        if (!dest)
            continue;
        if (seenFiles.has(dest.file))
            continue;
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
function renderDest(kind, file, previousText, missing, abs) {
    switch (kind) {
        case "mcpServers": {
            const current = previousText === null ? {} : readJsonObject(abs);
            const merged = mergeNamed(current.mcpServers && typeof current.mcpServers === "object"
                ? current.mcpServers
                : undefined, jsonServersFromClaude(missing));
            return `${JSON.stringify({ ...current, mcpServers: merged }, null, 2)}\n`;
        }
        case "vscode": {
            const current = previousText === null ? {} : readJsonObject(abs);
            const merged = mergeNamed(current.servers && typeof current.servers === "object"
                ? current.servers
                : undefined, vscodeServers(missing));
            return `${JSON.stringify({ ...current, servers: merged }, null, 2)}\n`;
        }
        case "opencode": {
            const current = previousText === null ? {} : readJsonObject(abs);
            const mcp = current.mcp && typeof current.mcp === "object" && !Array.isArray(current.mcp)
                ? current.mcp
                : {};
            const servers = mcp.servers && typeof mcp.servers === "object" && !Array.isArray(mcp.servers)
                ? mcp.servers
                : {};
            return `${JSON.stringify({ ...current, mcp: { ...mcp, servers: mergeNamed(servers, openCodeServers(missing)) } }, null, 2)}\n`;
        }
        case "gemini": {
            const current = previousText === null ? {} : readJsonObject(abs);
            const existing = current.mcpServers && typeof current.mcpServers === "object"
                ? current.mcpServers
                : {};
            return `${JSON.stringify({ ...current, mcpServers: mergeNamed(existing, jsonServersFromClaude(missing)) }, null, 2)}\n`;
        }
        case "toml": {
            const prefix = previousText && previousText.trim().length > 0 ? `${previousText.replace(/\s*$/, "")}\n\n` : "";
            return `${prefix}${missing.map(tomlBlock).join("\n")}`;
        }
        default: {
            const exhaustive = kind;
            return exhaustive;
        }
    }
    void file;
}
export function renderMcpSync(plans) {
    if (plans.length === 0)
        return "No MCP source config found for --from.\n";
    const lines = [];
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
export function applyMcpSync(root, plans) {
    const log = [];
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
export function parseFromAgent(value) {
    if (AGENT_IDS.includes(value))
        return value;
    throw new Error(`Unknown --from ${value}. Use: ${AGENT_IDS.join(",")}`);
}
export function destExists(root, agent) {
    const dest = MCP_DEST[agent];
    if (!dest)
        return false;
    return lexists(path.join(root, dest.file));
}
//# sourceMappingURL=mcp.js.map