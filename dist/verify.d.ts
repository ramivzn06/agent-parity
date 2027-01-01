import { type AgentId } from "./types.js";
export declare function initVerification(root: string, file: string, agents: AgentId[], source: string): void;
export declare function verifyProject(root: string): {
    schemaVersion: number;
    passed: boolean;
    results: {
        test: number;
        file: string;
        agent: "claude" | "codex" | "cursor" | "copilot" | "gemini" | "opencode" | "windsurf" | "cline" | "roo" | "kiro" | "zed" | "junie" | "amp" | "jules";
        source: string;
        expect: string;
        status: string;
        reason: string;
    }[];
};
export declare function formatVerification(report: ReturnType<typeof verifyProject>): string;
//# sourceMappingURL=verify.d.ts.map