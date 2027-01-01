import type { AgentId, Finding, Report, ScanResult } from "./types.js";
export interface AnalyzeOptions {
    agents?: AgentId[];
    ignore?: string[];
    instructionTokenBudget?: number;
    severity?: Record<string, "error" | "warn" | "info" | "off">;
    conflicts?: boolean;
    semantic?: boolean;
    baseline?: boolean;
    changed?: Set<string>;
}
export declare function scoreOf(findings: Finding[]): number;
export declare function analyze(root: string, options?: AnalyzeOptions): {
    report: Report;
    scan: ScanResult;
};
export declare function formatText(report: Report, options?: {
    width?: number;
    details?: boolean;
}): string;
export declare function badgeColor(score: number): "brightgreen" | "yellow" | "red";
export declare function formatBadge(report: Report): string;
export declare function formatJson(report: Report): string;
export declare function formatSarif(report: Report): string;
export declare function shouldFail(findings: Finding[], failOn: "error" | "warn" | "none"): boolean;
//# sourceMappingURL=report.d.ts.map