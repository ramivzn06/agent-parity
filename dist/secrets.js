import path from "node:path";
import { isFile, readText } from "./fsutil.js";
import { parseJsonc } from "./parse.js";
const TOKEN_PREFIX = /(?:^|[^A-Za-z0-9])(sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xoxb-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16})/;
const SECRET_KEY = /TOKEN|SECRET|KEY|PASSWORD|AUTH/i;
const PLACEHOLDER = /^(?:your[-_ ].*|changeme|placeholder|example|dummy|todo|replace[-_ ]?me|xxx+|<.*>|\$\{[^}]+\}|\{env:[^}]+\}|\$[A-Z_][A-Z0-9_]*|%[^%]+%)$/i;
/** Mask a secret so reports never print the literal value. */
export function maskSecret(value) {
    const trimmed = value.trim();
    if (trimmed.length <= 4)
        return "****";
    const prefix = trimmed.slice(0, Math.min(4, trimmed.length));
    return `${prefix}…****`;
}
function isPlaceholder(value) {
    const trimmed = value.trim();
    if (!trimmed)
        return true;
    if (PLACEHOLDER.test(trimmed))
        return true;
    if (/^\$\{[^}]+\}$/.test(trimmed) || /^\{env:[^}]+\}$/.test(trimmed))
        return true;
    if (/example|placeholder|changeme|your[-_ ]?(?:api[-_ ]?)?(?:key|token|secret)/i.test(trimmed))
        return true;
    if (/^(?:sk-)?(?:test|example|dummy|fake)/i.test(trimmed))
        return true;
    return false;
}
function looksLikeSecretLiteral(value) {
    if (isPlaceholder(value))
        return null;
    const prefix = TOKEN_PREFIX.exec(value);
    if (prefix?.[1])
        return "known token prefix";
    if (/^Bearer\s+\S+/i.test(value.trim()) && !isPlaceholder(value.replace(/^Bearer\s+/i, ""))) {
        const token = value.replace(/^Bearer\s+/i, "").trim();
        if (!isPlaceholder(token) && token.length >= 8)
            return "Bearer literal";
    }
    try {
        const url = new URL(value);
        if (url.username && url.password)
            return "URL userinfo";
    }
    catch {
        const userinfo = /^[a-z][a-z0-9+.-]*:\/\/([^/\s:@]+):([^/\s@]+)@/i.exec(value);
        if (userinfo?.[1] && userinfo[2] && !isPlaceholder(userinfo[2]))
            return "URL userinfo";
    }
    return null;
}
function secretKeyLiteral(key, value) {
    if (!SECRET_KEY.test(key))
        return false;
    if (isPlaceholder(value))
        return false;
    if (looksLikeSecretLiteral(value))
        return true;
    // High-confidence only: a long literal under a secret-bearing key, not a short label.
    return value.trim().length >= 16 && !/\s/.test(value.trim());
}
function walkJson(server, value, prefix, out) {
    if (typeof value === "string") {
        out.push({ server, field: prefix, key: prefix.split(".").pop() ?? prefix, value });
        return;
    }
    if (Array.isArray(value)) {
        value.forEach((item, index) => walkJson(server, item, `${prefix}[${index}]`, out));
        return;
    }
    if (value && typeof value === "object") {
        for (const [key, child] of Object.entries(value)) {
            walkJson(server, child, prefix ? `${prefix}.${key}` : key, out);
        }
    }
}
function jsonFields(parsed, keys) {
    const root = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    if (!root)
        return [];
    let block = null;
    for (const key of keys) {
        const value = root[key];
        if (value && typeof value === "object" && !Array.isArray(value)) {
            block = value;
            break;
        }
    }
    if (block && block.servers && typeof block.servers === "object" && !Array.isArray(block.servers)) {
        block = block.servers;
    }
    const servers = block ?? root;
    const out = [];
    for (const [name, server] of Object.entries(servers)) {
        if (name === "$schema" || name === "timeout" || name === "servers")
            continue;
        if (!server || typeof server !== "object")
            continue;
        walkJson(name, server, "", out);
    }
    return out;
}
function tomlFields(text) {
    const header = /^\s*\[mcp_servers\.(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))(?:\.([A-Za-z0-9_.-]+))?\]\s*$/gm;
    const matches = [];
    let match;
    while ((match = header.exec(text))) {
        const name = match[1] ?? match[2] ?? match[3];
        if (!name)
            continue;
        matches.push({ name, section: match[4] ?? "", index: match.index, end: match.index + match[0].length });
    }
    const out = [];
    matches.forEach((item, idx) => {
        const body = text.slice(item.end, matches[idx + 1]?.index ?? text.length);
        const lineRe = /^\s*([A-Za-z0-9_]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|\[([^\]]*)\])/gm;
        let line;
        while ((line = lineRe.exec(body))) {
            const key = line[1] ?? "";
            const field = item.section ? `${item.section}.${key}` : key;
            if (line[4] !== undefined) {
                const itemRe = /"([^"]*)"|'([^']*)'/g;
                let arg;
                let i = 0;
                while ((arg = itemRe.exec(line[4]))) {
                    out.push({ server: item.name, field: `${field}[${i}]`, key, value: arg[1] ?? arg[2] ?? "" });
                    i++;
                }
            }
            else {
                out.push({ server: item.name, field, key, value: line[2] ?? line[3] ?? "" });
            }
        }
        const tableRe = /^\s*([A-Za-z0-9_]+)\s*=\s*\{([^}]*)\}/gm;
        let table;
        while ((table = tableRe.exec(body))) {
            const key = table[1] ?? "";
            const pair = /([A-Za-z0-9_]+)\s*=\s*"([^"]*)"/g;
            let entry;
            while ((entry = pair.exec(table[2] ?? ""))) {
                out.push({
                    server: item.name,
                    field: `${item.section ? `${item.section}.` : ""}${key}.${entry[1]}`,
                    key: entry[1] ?? key,
                    value: entry[2] ?? "",
                });
            }
        }
    });
    return out;
}
function fieldsFor(root, source) {
    const abs = path.join(root, source.file);
    if (!isFile(abs))
        return [];
    const text = readText(abs) ?? "";
    if (source.file.endsWith(".toml"))
        return tomlFields(text);
    try {
        const parsed = parseJsonc(text);
        if (source.file === ".vscode/mcp.json")
            return jsonFields(parsed, ["servers", "mcpServers"]);
        if (source.file.startsWith("opencode."))
            return jsonFields(parsed, ["mcp"]);
        return jsonFields(parsed, ["mcpServers", "servers"]);
    }
    catch {
        return [];
    }
}
const SCAN_FIELDS = /(?:^|\.)(env|environment|headers|http_headers|args|url|command|auth)(?:\.|\[|$)/i;
export function findSecrets(scan) {
    const hits = [];
    for (const source of scan.mcp) {
        if (source.parseError)
            continue;
        for (const field of fieldsFor(scan.root, source)) {
            if (!SCAN_FIELDS.test(field.field) && !SECRET_KEY.test(field.key))
                continue;
            const reason = looksLikeSecretLiteral(field.value) ?? (secretKeyLiteral(field.key, field.value) ? "literal secret" : null);
            if (!reason)
                continue;
            hits.push({
                file: source.file,
                server: field.server,
                field: field.field,
                masked: maskSecret(field.value),
                reason,
            });
        }
    }
    return hits;
}
function syntaxOf(value) {
    if (/\{env:[^}]+\}/.test(value))
        return "brace-env";
    if (/\$\{env:[^}]+\}/.test(value))
        return "dollar-env";
    if (/\$\{input:[^}]+\}/.test(value) || /\$\{workspaceFolder/.test(value) || /\$\{userHome\}/.test(value)) {
        return "vscode-env";
    }
    if (/\$\{[A-Za-z_][A-Za-z0-9_]*(?::-?[^}]*)?\}/.test(value))
        return "dollar";
    if (/(?:^|[^$])\$[A-Za-z_][A-Za-z0-9_]*/.test(value))
        return "gemini-dollar";
    return null;
}
/** Interpolation each scanned file's readers actually document. */
function supported(file, syntax) {
    switch (file) {
        case ".mcp.json":
        case ".github/mcp.json":
            // Claude Code and Copilot CLI document ${VAR}. VS Code Copilot also reads workspace .mcp.json with ${NAME}.
            return syntax === "dollar";
        case ".cursor/mcp.json":
            return syntax === "dollar-env" || syntax === "vscode-env";
        case ".vscode/mcp.json":
            return syntax === "vscode-env" || syntax === "dollar-env";
        case ".gemini/settings.json":
            return syntax === "dollar" || syntax === "gemini-dollar";
        case "opencode.json":
        case "opencode.jsonc":
            return syntax === "brace-env";
        case ".codex/config.toml":
            // Codex documents env_vars, bearer_token_env_var, and env_http_headers. No ${} interpolation.
            return false;
        case ".devin/mcp_config.json":
        case ".windsurf/mcp_config.json":
            return syntax === "dollar-env";
        default:
            return true;
    }
}
export function findUnsupportedInterpolation(scan) {
    const hits = [];
    for (const source of scan.mcp) {
        if (source.parseError)
            continue;
        for (const field of fieldsFor(scan.root, source)) {
            const syntax = syntaxOf(field.value);
            if (!syntax)
                continue;
            if (supported(source.file, syntax))
                continue;
            hits.push({
                file: source.file,
                server: field.server,
                field: field.field,
                syntax,
                agents: source.agents,
            });
        }
    }
    return hits;
}
export function checkSecrets(scan) {
    const findings = [];
    const secrets = findSecrets(scan);
    const byFile = new Map();
    for (const hit of secrets) {
        const list = byFile.get(hit.file) ?? [];
        list.push(hit);
        byFile.set(hit.file, list);
    }
    for (const [file, hits] of byFile) {
        const source = scan.mcp.find((item) => item.file === file);
        const sample = hits
            .slice(0, 4)
            .map((hit) => `${hit.server}.${hit.field}=${hit.masked}`)
            .join(", ");
        findings.push({
            id: "MCP03",
            severity: "error",
            file,
            agents_affected: source?.agents ?? [],
            message: `${file} contains ${hits.length} hardcoded secret${hits.length === 1 ? "" : "s"} (${sample}${hits.length > 4 ? ", …" : ""}). Values are masked.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const interps = findUnsupportedInterpolation(scan);
    const interpByFile = new Map();
    for (const hit of interps) {
        const list = interpByFile.get(hit.file) ?? [];
        list.push(hit);
        interpByFile.set(hit.file, list);
    }
    for (const [file, hits] of interpByFile) {
        const source = scan.mcp.find((item) => item.file === file);
        const sample = hits
            .slice(0, 4)
            .map((hit) => `${hit.server}.${hit.field}`)
            .join(", ");
        findings.push({
            id: "MCP04",
            severity: "warn",
            file,
            agents_affected: source?.agents ?? [],
            message: `${file} uses environment interpolation that this client does not document (${sample}${hits.length > 4 ? ", …" : ""}).`,
            fix: { kind: "manual", diff: "" },
        });
    }
    return findings;
}
//# sourceMappingURL=secrets.js.map