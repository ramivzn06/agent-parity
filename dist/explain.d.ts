import type { AgentId } from "./types.js";
export interface ExplainFile {
    path: string;
    bytes: number;
    tokens: number;
    role: "loaded" | "import" | "shadowed" | "ignored";
    reason?: string;
}
export interface ExplainAgent {
    id: AgentId;
    label: string;
    instructions: ExplainFile[];
    rules: ExplainFile[];
    skills: string[];
    mcp: {
        file: string;
        servers: string[];
    }[];
    copilotCli?: {
        servers: {
            name: string;
            file: string;
        }[];
        error?: string;
    };
    ignore: string;
    bytes: number;
    tokens: number;
    docs: string;
    extensions: string[];
}
export interface ExplainReport {
    dir: string;
    agents: ExplainAgent[];
}
/** Rough token estimate: UTF-8 bytes / 4. Not a tokenizer. */
export declare function estimateTokens(bytes: number): number;
export declare function explainReport(root: string, target: string, agents?: AgentId[]): ExplainReport;
export declare function formatExplain(report: ExplainReport): string;
export declare function explainDir(root: string, target: string, agents?: AgentId[]): string;
//# sourceMappingURL=explain.d.ts.map