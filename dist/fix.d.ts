import type { Finding } from "./types.js";
export declare function renderFixDiffs(findings: Finding[]): string;
export declare function applyFixes(root: string, findings: Finding[], yes: boolean): Promise<string[]>;
//# sourceMappingURL=fix.d.ts.map