#!/usr/bin/env node
import type { AgentId, FailOn } from "./types.js";
interface Args {
    command: "diagnose" | "explain" | "help" | "version";
    target: string;
    explainDir: string | null;
    json: boolean;
    sarif: boolean;
    fix: boolean;
    dryRun: boolean;
    yes: boolean;
    agents: AgentId[] | null;
    failOn: FailOn | null;
    ignore: string[];
}
export declare function parseArgs(argv: string[]): Args;
export declare function main(argv?: string[]): Promise<number>;
export {};
//# sourceMappingURL=cli.d.ts.map