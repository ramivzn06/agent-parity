import { VERSION } from "./version.js";
import { explainReport } from "./explain.js";
import { renderFixDiffs } from "./fix.js";
import { analyze, formatText } from "./report.js";
import { AGENT_IDS } from "./types.js";
const TOOLS = [
    {
        name: "check_parity",
        description: "Read-only parity report for a repository. Returns structured JSON and a short markdown summary.",
        inputSchema: {
            type: "object",
            properties: {
                path: { type: "string", description: "Repository path. Defaults to the server working directory." },
            },
        },
    },
    {
        name: "explain_context",
        description: "Per-agent instruction load order, token estimate, and ignore coverage for a directory.",
        inputSchema: {
            type: "object",
            properties: {
                path: { type: "string", description: "Repository path." },
                dir: { type: "string", description: "Directory to explain. Defaults to the repository root." },
            },
        },
    },
    {
        name: "preview_fix",
        description: "Preview safe symlink and @AGENTS.md import fixes. Does not write files.",
        inputSchema: {
            type: "object",
            properties: {
                path: { type: "string", description: "Repository path." },
            },
        },
    },
];
function textResult(markdown, data) {
    return {
        content: [
            { type: "text", text: markdown },
            { type: "text", text: JSON.stringify(data) },
        ],
        structuredContent: data,
    };
}
function argPath(params, fallback) {
    if (!params || typeof params !== "object")
        return fallback;
    const args = params.arguments;
    if (!args || typeof args !== "object")
        return fallback;
    const value = args.path;
    return typeof value === "string" && value.trim() ? value : fallback;
}
function argDir(params) {
    if (!params || typeof params !== "object")
        return ".";
    const args = params.arguments;
    if (!args || typeof args !== "object")
        return ".";
    const value = args.dir;
    return typeof value === "string" && value.trim() ? value : ".";
}
export function handleMcpMessage(message, root) {
    const id = message.id ?? null;
    const method = message.method ?? "";
    if (method === "notifications/initialized" || method === "notifications/cancelled")
        return null;
    if (method === "initialize") {
        return {
            jsonrpc: "2.0",
            id,
            result: {
                protocolVersion: "2024-11-05",
                capabilities: { tools: {} },
                serverInfo: { name: "agent-parity", version: VERSION },
            },
        };
    }
    if (method === "ping")
        return { jsonrpc: "2.0", id, result: {} };
    if (method === "tools/list")
        return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
    if (method === "tools/call") {
        const params = message.params && typeof message.params === "object" ? message.params : {};
        const name = params.name ?? "";
        const target = argPath(message.params, root);
        try {
            if (name === "check_parity") {
                const { report } = analyze(target);
                const markdown = `Score ${report.score}/100 with ${report.findings.length} finding${report.findings.length === 1 ? "" : "s"}.\n\n\`\`\`\n${formatText(report).trim()}\n\`\`\``;
                return { jsonrpc: "2.0", id, result: textResult(markdown, report) };
            }
            if (name === "explain_context") {
                const report = explainReport(target, argDir(message.params), [...AGENT_IDS]);
                const markdown = report.agents
                    .map((agent) => `- ${agent.label}: ${agent.tokens} tokens, ignore ${agent.ignore}`)
                    .join("\n");
                return { jsonrpc: "2.0", id, result: textResult(markdown, report) };
            }
            if (name === "preview_fix") {
                const { report } = analyze(target);
                const diff = renderFixDiffs(report.findings);
                return {
                    jsonrpc: "2.0",
                    id,
                    result: textResult(diff.trim() || "No safe automatic fixes.", { diff, findings: report.findings }),
                };
            }
            return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool ${name}` } };
        }
        catch (err) {
            const messageText = err instanceof Error ? err.message : String(err);
            return { jsonrpc: "2.0", id, error: { code: -32000, message: messageText } };
        }
    }
    if (id === null)
        return null;
    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown method ${method}` } };
}
/** Minimal MCP stdio server. No extra runtime dependency. */
export async function runMcpServer(root) {
    let buffer = "";
    process.stdin.setEncoding("utf8");
    for await (const chunk of process.stdin) {
        buffer += chunk;
        while (true) {
            const headerEnd = buffer.indexOf("\r\n\r\n");
            if (headerEnd < 0) {
                const newline = buffer.indexOf("\n");
                if (newline < 0)
                    break;
                const line = buffer.slice(0, newline).trim();
                buffer = buffer.slice(newline + 1);
                if (!line)
                    continue;
                const reply = handleMcpMessage(JSON.parse(line), root);
                if (reply)
                    process.stdout.write(`${JSON.stringify(reply)}\n`);
                continue;
            }
            const header = buffer.slice(0, headerEnd);
            const lengthMatch = /Content-Length:\s*(\d+)/i.exec(header);
            const length = lengthMatch ? Number(lengthMatch[1]) : 0;
            if (buffer.length < headerEnd + 4 + length)
                break;
            const body = buffer.slice(headerEnd + 4, headerEnd + 4 + length);
            buffer = buffer.slice(headerEnd + 4 + length);
            const reply = handleMcpMessage(JSON.parse(body), root);
            if (reply) {
                const payload = JSON.stringify(reply);
                process.stdout.write(`Content-Length: ${Buffer.byteLength(payload)}\r\n\r\n${payload}`);
            }
        }
    }
}
//# sourceMappingURL=mcp-server.js.map