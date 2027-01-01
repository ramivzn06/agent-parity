#!/usr/bin/env node
import type { AgentId, FailOn } from "./types.js";
interface Args {
    command: "compare" | "diagnose" | "explain" | "init" | "sync" | "mcp" | "why" | "rules" | "help" | "version";
    target: string;
    explainDir: string | null;
    whyPath: string | null;
    ruleId: string | null;
    whyAgent: AgentId | null;
    json: boolean;
    sarif: boolean;
    badge: boolean;
    fix: boolean;
    fixMcp: boolean;
    mcp: boolean;
    from: AgentId | null;
    dryRun: boolean;
    write: boolean;
    yes: boolean;
    agents: AgentId[] | null;
    failOn: FailOn | null;
    ignore: string[];
    github: boolean;
    junit: boolean;
    markdown: boolean;
    updateBaseline: boolean;
    changed: string | null;
    details?: boolean;
    conflicts?: boolean;
    semantic?: boolean;
    html?: string;
    base?: string;
    noBaseline: boolean;
}
export declare function parseArgs(argv: string[]): Args;
export declare function main(argv?: string[]): Promise<number>;
export {};
//# sourceMappingURL=cli.d.ts.map