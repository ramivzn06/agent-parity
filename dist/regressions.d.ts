import { type AnalyzeOptions } from "./report.js";
export declare function compareRevisions(root: string, base: string, head: string | undefined, options?: AnalyzeOptions, dir?: string): {
    schemaVersion: number;
    base: string;
    head: string;
    dir: string;
    before: number;
    after: number;
    agents: {
        id: "claude" | "codex" | "cursor" | "copilot" | "gemini" | "opencode" | "windsurf" | "cline" | "roo" | "kiro" | "zed" | "junie" | "amp" | "jules";
        label: string;
        before: number;
        after: number;
        lost: string[];
        gained: string[];
    }[];
    introduced: {
        id: string;
        severity: import("./types.js").Severity;
        file: string;
        message: string;
        agents_affected: ("claude" | "codex" | "cursor" | "copilot" | "gemini" | "opencode" | "windsurf" | "cline" | "roo" | "kiro" | "zed" | "junie" | "amp" | "jules")[];
    }[];
    resolved: {
        id: string;
        severity: import("./types.js").Severity;
        file: string;
        message: string;
        agents_affected: ("claude" | "codex" | "cursor" | "copilot" | "gemini" | "opencode" | "windsurf" | "cline" | "roo" | "kiro" | "zed" | "junie" | "amp" | "jules")[];
    }[];
};
export type RegressionReport = ReturnType<typeof compareRevisions>;
export declare function formatRegressions(r: RegressionReport): string;
//# sourceMappingURL=regressions.d.ts.map