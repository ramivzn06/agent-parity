import type { AgentId, FailOn } from "./types.js";
export interface FileConfig {
    agents?: AgentId[];
    failOn?: FailOn;
    ignore?: string[];
}
export declare function loadConfig(root: string): FileConfig;
//# sourceMappingURL=config.d.ts.map