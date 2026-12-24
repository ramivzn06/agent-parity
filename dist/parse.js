import crypto from "node:crypto";
/** Strip // and /* *\/ comments and trailing commas so JSONC can be parsed. */
export function parseJsonc(text) {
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
            if (c === quote)
                inString = false;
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
            while (i < text.length && text[i] !== "\n")
                i++;
            continue;
        }
        if (c === "/" && next === "*") {
            i += 2;
            while (i < text.length && !(text[i] === "*" && text[i + 1] === "/"))
                i++;
            i += 2;
            continue;
        }
        out += c;
        i++;
    }
    out = out.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(out);
}
export function sha1Short(text) {
    return crypto.createHash("sha1").update(text).digest("hex").slice(0, 10);
}
/**
 * Claude Code `@path` imports. Code spans and fenced blocks are ignored.
 * https://code.claude.com/docs/en/memory
 */
export function markdownImports(text) {
    const stripped = stripMarkdownCode(text);
    const lines = stripped.split(/\r?\n/);
    const found = [];
    lines.forEach((line, idx) => {
        const re = /(?:^|[\s(])@([^\s`]+)/g;
        let match;
        while ((match = re.exec(line))) {
            const raw = match[1] ?? "";
            const cleaned = raw.replace(/[),.;:]+$/, "");
            if (cleaned.length === 0)
                continue;
            found.push({ path: cleaned, line: idx + 1 });
        }
    });
    return found;
}
export function stripMarkdownCode(text) {
    return text
        .replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, " "))
        .replace(/`[^`\n]*`/g, (span) => " ".repeat(span.length));
}
export function mentionsPath(text, needle) {
    return text.includes(needle);
}
const RULE_RE = /\b(never|always|must|do not|don't|only|required|forbidden|jamais|toujours)\b/i;
export function normalizedLines(text) {
    const out = new Set();
    for (const raw of text.split(/\r?\n/)) {
        let line = raw.trim().toLowerCase();
        line = line.replace(/[`*_>#\-\[\]()]/g, "");
        line = line.replace(/\s+/g, " ").trim();
        if (line.length >= 4)
            out.add(line);
    }
    return out;
}
export function jaccard(a, b) {
    if (a.size === 0 && b.size === 0)
        return 1;
    let inter = 0;
    for (const item of a)
        if (b.has(item))
            inter++;
    const union = a.size + b.size - inter;
    return union === 0 ? 1 : inter / union;
}
export function rulesOnlyIn(source, other) {
    const out = [];
    for (const line of source) {
        if (!other.has(line) && RULE_RE.test(line))
            out.push(line);
    }
    return out.sort().slice(0, 12);
}
export function looksIntentional(text) {
    // A bare "intentionally" is ordinary prose (deno CLAUDE.md). Only a stated
    // decision to keep agent files different should silence a parity finding.
    return /intentional(?:ly)?\s+(?:different|agent-specific|split|diverge)|agent-specific|preserve .{0,40}difference/i.test(text);
}
/**
 * Server names from a small subset of TOML: [mcp_servers.name] and
 * [mcp_servers."name"]. Codex project MCP lives in .codex/config.toml.
 * https://learn.chatgpt.com/docs/config-file/config-reference
 */
export function tomlMcpServers(text) {
    return tomlMcpDetails(text).map((server) => server.name);
}
const SECRET_MCP_KEYS = new Set([
    "env",
    "environment",
    "headers",
    "http_headers",
    "env_http_headers",
    "auth",
    "oauth",
    "oauthClientId",
    "oauthClientSecret",
    "oauth_client_id",
    "oauth_client_secret",
    "bearer_token",
    "bearer_token_env_var",
    "apiKey",
    "api_key",
    "token",
    "password",
    "secret",
]);
export function isSecretMcpKey(key) {
    return SECRET_MCP_KEYS.has(key) || /secret|token|password|api[_-]?key/i.test(key);
}
function stringField(record, keys) {
    for (const key of keys) {
        const value = record[key];
        if (typeof value === "string" && value.trim())
            return value;
    }
    return null;
}
function stringList(value) {
    if (typeof value === "string" && value.trim())
        return [value];
    if (!Array.isArray(value))
        return [];
    return value.filter((item) => typeof item === "string");
}
/** Public MCP fields only. env, headers, and credential keys are dropped. */
export function publicMcpServer(name, value) {
    const record = asRecord(value) ?? {};
    const commandValue = record.command;
    let command = null;
    let args = stringList(record.args);
    if (typeof commandValue === "string" && commandValue.trim())
        command = commandValue;
    else if (Array.isArray(commandValue)) {
        const parts = stringList(commandValue);
        command = parts[0] ?? null;
        args = parts.slice(1);
    }
    return {
        name,
        command,
        args,
        url: stringField(record, ["url", "httpUrl", "http_url"]),
        type: stringField(record, ["type", "transport"]),
    };
}
function serverMap(value, keys) {
    const root = asRecord(value);
    if (!root)
        return null;
    for (const key of keys) {
        const block = asRecord(root[key]);
        if (block)
            return block;
    }
    return null;
}
export function jsonMcpDetails(value, keys) {
    const block = serverMap(value, keys);
    if (block) {
        return Object.keys(block)
            .sort()
            .map((name) => publicMcpServer(name, block[name]));
    }
    const root = asRecord(value);
    if (!root)
        return [];
    return Object.keys(root)
        .filter((key) => key !== "$schema" && !isSecretMcpKey(key))
        .sort()
        .filter((key) => asRecord(root[key]))
        .map((name) => publicMcpServer(name, root[name]));
}
export function openCodeMcpDetails(value) {
    const root = asRecord(value);
    if (!root)
        return [];
    const mcp = asRecord(root.mcp);
    if (!mcp)
        return [];
    const nested = asRecord(mcp.servers);
    const block = nested ?? mcp;
    return Object.keys(block)
        .filter((key) => key !== "timeout" && key !== "servers")
        .sort()
        .map((name) => publicMcpServer(name, block[name]));
}
export function tomlMcpDetails(text) {
    const header = /^\s*\[mcp_servers\.(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))\]\s*$/gm;
    const matches = [];
    let match;
    while ((match = header.exec(text))) {
        const name = match[1] ?? match[2] ?? match[3];
        if (!name)
            continue;
        matches.push({ name, index: match.index, end: match.index + match[0].length });
    }
    return matches
        .map((item, idx) => {
        const body = text.slice(item.end, matches[idx + 1]?.index ?? text.length);
        const command = /^\s*command\s*=\s*"([^"]*)"/m.exec(body)?.[1] ?? /^\s*command\s*=\s*'([^']*)'/m.exec(body)?.[1] ?? null;
        const url = /^\s*url\s*=\s*"([^"]*)"/m.exec(body)?.[1] ?? /^\s*url\s*=\s*'([^']*)'/m.exec(body)?.[1] ?? null;
        const type = /^\s*type\s*=\s*"([^"]*)"/m.exec(body)?.[1] ?? null;
        const argsMatch = /^\s*args\s*=\s*\[([^\]]*)\]/m.exec(body);
        const args = [];
        if (argsMatch?.[1]) {
            const itemRe = /"([^"]*)"|'([^']*)'/g;
            let arg;
            while ((arg = itemRe.exec(argsMatch[1])))
                args.push(arg[1] ?? arg[2] ?? "");
        }
        return { name: item.name, command, args, url, type };
    })
        .sort((a, b) => a.name.localeCompare(b.name));
}
export function tomlInteger(text, key) {
    const re = new RegExp(`^\\s*${key}\\s*=\\s*(\\d+)\\s*$`, "m");
    const match = re.exec(text);
    if (!match?.[1])
        return null;
    const value = Number(match[1]);
    return Number.isFinite(value) ? value : null;
}
export function tomlStringArray(text, key) {
    const re = new RegExp(`^\\s*${key}\\s*=\\s*\\[([^\\]]*)\\]`, "m");
    const match = re.exec(text);
    if (!match)
        return null;
    const body = match[1] ?? "";
    const values = [];
    const item = /"([^"]*)"|'([^']*)'/g;
    let m;
    while ((m = item.exec(body)))
        values.push(m[1] ?? m[2] ?? "");
    return values;
}
function asRecord(value) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
        return value;
    }
    return null;
}
export function jsonMcpServers(value, keys) {
    const root = asRecord(value);
    if (!root)
        return [];
    for (const key of keys) {
        const block = asRecord(root[key]);
        if (block)
            return Object.keys(block).sort();
    }
    return [];
}
/**
 * OpenCode accepts both the v1 flat `mcp.<name>` map and the v2 `mcp.servers` map.
 * https://opencode.ai/docs/mcp-servers/
 * https://opencode.ai/docs/migrate-v1/
 */
export function openCodeMcpServers(value) {
    const root = asRecord(value);
    if (!root)
        return [];
    const mcp = asRecord(root.mcp);
    if (!mcp)
        return [];
    const nested = asRecord(mcp.servers);
    if (nested)
        return Object.keys(nested).sort();
    return Object.keys(mcp)
        .filter((key) => key !== "timeout" && key !== "servers")
        .sort();
}
export function geminiContextFileNames(value) {
    const root = asRecord(value);
    if (!root)
        return null;
    const context = asRecord(root.context);
    const fileName = context?.fileName ?? root.contextFileName;
    if (typeof fileName === "string" && fileName.trim())
        return [fileName.trim()];
    if (Array.isArray(fileName)) {
        return fileName.filter((item) => typeof item === "string" && item.trim().length > 0);
    }
    return null;
}
//# sourceMappingURL=parse.js.map