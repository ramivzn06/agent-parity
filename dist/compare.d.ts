import { type ExplainFile } from "./explain.js";
import { type AgentId } from "./types.js";
export declare function compareAgents(root: string, dir: string, agents: AgentId[]): {
    schemaVersion: 1;
    dir: string;
    left: {
        id: "claude" | "codex" | "cursor" | "copilot" | "gemini" | "opencode" | "windsurf" | "cline" | "roo" | "kiro" | "zed" | "junie" | "amp" | "jules";
        label: string;
        instructions: {
            target: string;
            path: string;
            bytes: number;
            tokens: number;
            role: "loaded" | "import" | "shadowed" | "ignored";
            reason?: string;
        }[];
        unavailable: ExplainFile[];
        mcpSources: {
            file: string;
            servers: string[];
        }[];
    };
    right: {
        id: "claude" | "codex" | "cursor" | "copilot" | "gemini" | "opencode" | "windsurf" | "cline" | "roo" | "kiro" | "zed" | "junie" | "amp" | "jules";
        label: string;
        instructions: {
            target: string;
            path: string;
            bytes: number;
            tokens: number;
            role: "loaded" | "import" | "shadowed" | "ignored";
            reason?: string;
        }[];
        unavailable: ExplainFile[];
        mcpSources: {
            file: string;
            servers: string[];
        }[];
    };
    instructions: {
        shared: string[];
        leftOnly: string[];
        rightOnly: string[];
    };
    rules: {
        shared: string[];
        leftOnly: string[];
        rightOnly: string[];
    };
    conditionalRules: {
        shared: string[];
        leftOnly: string[];
        rightOnly: string[];
    };
    skills: {
        shared: string[];
        leftOnly: string[];
        rightOnly: string[];
    };
    mcp: {
        shared: string[];
        leftOnly: string[];
        rightOnly: string[];
    };
};
export type Comparison = ReturnType<typeof compareAgents>;
export declare function formatComparison(report: Comparison): string;
//# sourceMappingURL=compare.d.ts.map