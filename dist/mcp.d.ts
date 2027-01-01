import type { AgentId, McpServerPublic, McpSource, ScanResult } from "./types.js";
export declare const MCP_DEST: Partial<Record<AgentId, {
    file: string;
    kind: "mcpServers" | "vscode" | "opencode" | "toml" | "gemini";
}>>;
export declare function endpointKey(server: McpServerPublic): string;
export declare function sourceForAgent(scan: ScanResult, agent: AgentId): McpSource | undefined;
export declare function detailsByName(source: McpSource | undefined): Map<string, McpServerPublic>;
export interface McpSyncPlan {
    agent: AgentId;
    file: string;
    added: string[];
    skipped: string[];
    nextText: string;
    previousText: string | null;
}
export declare function planMcpSync(root: string, scan: ScanResult, from: AgentId, agents: AgentId[]): McpSyncPlan[];
export declare function renderMcpSync(plans: McpSyncPlan[]): string;
/** Stage all bytes before init. Each replacement is atomic, not the entire batch. */
export declare function applyMcpSync(root: string, plans: McpSyncPlan[], beforeCommit?: () => void): string[];
export declare function parseFromAgent(value: string): AgentId;
export declare function destExists(root: string, agent: AgentId): boolean;
//# sourceMappingURL=mcp.d.ts.map