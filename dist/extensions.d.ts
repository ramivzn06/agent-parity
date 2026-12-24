import type { AgentId, Finding, ScanResult } from "./types.js";
export type ExtensionKind = "command" | "subagent" | "hook" | "prompt";
export interface ExtensionRecord {
    kind: ExtensionKind;
    rel: string;
    agents: AgentId[];
    docs: string;
}
export declare function discoverExtensions(root: string): ExtensionRecord[];
export declare function checkExtensions(scan: ScanResult): Finding[];
//# sourceMappingURL=extensions.d.ts.map