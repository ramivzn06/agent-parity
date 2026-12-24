import type { AgentId, Finding, IgnoreCoverage, ScanResult } from "./types.js";
export declare function scanIgnore(root: string): IgnoreCoverage[];
export declare function checkIgnore(scan: ScanResult): Finding[];
export declare function ignoreSummary(scan: ScanResult, agent: AgentId): string;
//# sourceMappingURL=ignore.d.ts.map