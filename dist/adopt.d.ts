import type { Finding, Severity } from "./types.js";
export declare const BASELINE_FILE = ".agent-parity-baseline.json";
export interface BaselineFile {
    schemaVersion: 1;
    findings: {
        id: string;
        file: string;
        message: string;
    }[];
}
export declare function fingerprint(finding: Pick<Finding, "id" | "file" | "message">): string;
export declare function loadBaseline(root: string): Set<string>;
export declare function writeBaseline(root: string, findings: Finding[]): void;
export declare function applyBaseline(findings: Finding[], baseline: Set<string>): {
    kept: Finding[];
    hidden: number;
};
export declare function suppressed(root: string, finding: Finding): boolean;
export declare function fileSuppressed(lines: string[], id: string): boolean;
export declare function lineSuppressed(lines: string[], id: string, lineNumber?: number): boolean;
export declare function applySeverity(findings: Finding[], overrides: Record<string, Severity | "off">): Finding[];
export declare function changedFiles(root: string, ref: string): Set<string> | null;
export declare function filterChanged(findings: Finding[], changed: Set<string>): Finding[];
//# sourceMappingURL=adopt.d.ts.map