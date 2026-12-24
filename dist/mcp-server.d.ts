interface JsonRpc {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: unknown;
}
export declare function handleMcpMessage(message: JsonRpc, root: string): unknown | null;
/** Minimal MCP stdio server. No extra runtime dependency. */
export declare function runMcpServer(root: string): Promise<void>;
export {};
//# sourceMappingURL=mcp-server.d.ts.map