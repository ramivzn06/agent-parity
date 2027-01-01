import { type AgentId } from "./types.js";
export interface TraceEntry {
    path: string;
    kind: "instruction" | "rule";
    status: "loaded" | "skipped" | "uncertain";
    reason: string;
}
export interface TraceReport {
    schemaVersion: 1;
    file: string;
    agents: {
        id: AgentId;
        label: string;
        entries: TraceEntry[];
    }[];
}
export declare function localPath(root: string, rel: string): string | null;
export declare function reportTarget(root: string, input: string, kind: "file" | "directory"): string;
export declare function ruleScope(rel: string): string;
export declare function appliesIn(scope: string, target: string): boolean;
export declare function traceFile(root: string, file: string, agents?: AgentId[]): TraceReport;
export declare function formatTrace(result: TraceReport, explain?: boolean): string;
//# sourceMappingURL=trace.d.ts.map