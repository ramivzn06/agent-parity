import { type AgentId } from "./types.js";
export declare function contextReport(root: string, dir: string, agents?: AgentId[]): {
    schemaVersion: 1;
    dir: string;
    agents: {
        id: "claude" | "codex" | "cursor" | "copilot" | "gemini" | "opencode" | "windsurf" | "cline" | "roo" | "kiro" | "zed" | "junie" | "amp" | "jules";
        label: string;
        bytes: number;
        tokens: number;
        duplicateTokens: number;
        duplicates: {
            tokens: number;
            original: string;
            copy: string;
            bytes: number;
        }[];
        unchecked: string[];
        sources: {
            reason?: string;
            path: string;
            bytes: number;
            tokens: number;
        }[];
    }[];
};
export type ContextReport = ReturnType<typeof contextReport>;
export declare function formatContext(report: ContextReport): string;
//# sourceMappingURL=context.d.ts.map