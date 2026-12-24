import type { AgentId, Finding, ScanResult } from "./types.js";
export interface MissingRef {
    file: string;
    line: number;
    ref: string;
    kind: "path" | "script";
}
export declare function findMissingRefs(scan: ScanResult): MissingRef[];
export declare function codexTruncation(scan: ScanResult): {
    file: string;
    overflow: number;
    budget: number;
} | null;
export declare function checkRot(scan: ScanResult, tokenBudget?: number, agents?: AgentId[]): Finding[];
//# sourceMappingURL=rot.d.ts.map