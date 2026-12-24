import type { AgentId, FailOn } from "./types.js";
export interface FileConfig {
    agents?: AgentId[];
    failOn?: FailOn;
    ignore?: string[];
    /** INS12 budget. Default 8000 tokens, estimated as UTF-8 bytes / 4. */
    instructionTokenBudget?: number;
}
export declare function loadConfig(root: string): FileConfig;
//# sourceMappingURL=config.d.ts.map